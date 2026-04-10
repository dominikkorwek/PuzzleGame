---
name: Fix disk growth cleanup
overview: Link puzzle_images to image_library via FK so image_library owns all source files, add piece file cleanup on game delete, and clean up temp normalized squares.
todos:
  - id: schema-fk
    content: Add libraryImageId FK to puzzle_images in schema.ts + new Drizzle relations for imageLibrary <-> puzzleImages
    status: completed
  - id: ddl-migration
    content: Update CREATE TABLE DDL and add ALTER TABLE migration for existing data in client.ts
    status: completed
  - id: repo-puzzle-image
    content: Update PuzzleImageRepository.create to accept libraryImageId
    status: completed
  - id: repo-image-library
    content: "Update ImageLibraryRepository: insert returns id; add getReferencingGameCount; add deleteWithCascade"
    status: completed
  - id: repo-game-delete
    content: Update GameRepository.deleteGame to also delete piece files from disk and the puzzle_images row
    status: completed
  - id: vm-image-library
    content: Update useImageLibraryViewModel with confirmation modal state and cascade delete logic
    status: completed
  - id: screen-confirm-modal
    content: Add confirmation Modal to ImageLibraryScreen with cancel/confirm and game count warning
    status: completed
  - id: vm-start-game
    content: Update useGameSettingsViewModel.startGame to pass libraryImageId to PuzzleImageRepository.create; clean up temp square file
    status: completed
  - id: thumbnails
    content: Add thumbnailUri column to image_library, generate 300px thumbnails for bundled photos in syncBundledPreparedPhotos, use in ImageLibraryScreen
    status: completed
  - id: gallery-lite
    content: Add getAllGamesLite (without pieces) to GameRepository, update useGalleryViewModel to load pieces only for selected game
    status: completed
  - id: temp-square-abandoned
    content: Clean up previous temp square when user picks a new image, and on screen unmount
    status: completed
  - id: storeduri-orphan
    content: Delete orphaned storedUri file if startGame returns early before DB insert
    status: completed
  - id: thumb-stale-cleanup
    content: Clean up stale thumbnail files in syncBundledPreparedPhotos alongside existing stale bundled photo cleanup
    status: completed
isProject: false
---

# Fix unbounded disk growth via image_library FK

## Problem

`puzzle_images.uri` and `image_library.imageUri` point to the **same file** with no DB-level link. Deleting from either side orphans or breaks the other. Piece files in cache are never cleaned up either.

## Design: make `image_library` the single file owner

```mermaid
flowchart LR
  subgraph db [Database]
    games -->|"imageId FK"| puzzle_images
    puzzle_images -->|"libraryImageId FK"| image_library
  end
  image_library -->|"owns"| SourceFile["custom_photos/source_*.jpg"]
  puzzle_pieces -->|"owns"| PieceFiles["cache/puzzle_pieces/piece_*.jpg"]
```



- **Delete a game** -> delete piece files from disk, delete `puzzle_pieces` + `games` + `puzzle_images` rows. Source file stays (owned by `image_library`).
- **Delete from library** -> check if any `puzzle_images.library_image_id` references this entry. If yes, refuse with Toast. If no, delete the DB row and the file.

---

## Step 1: Schema -- [schema.ts](src/db/schema.ts)

Add `libraryImageId` FK column to `puzzle_images`:

```typescript
export const puzzleImages = sqliteTable('puzzle_images', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  libraryImageId: integer('library_image_id').references(() => imageLibrary.id).notNull(),
  uri: text('uri').notNull(),
  name: text('name'),
  createdAt: integer('created_at').notNull(),
});
```

Add new Drizzle relations connecting the two tables (both directions):

```typescript
export const imageLibraryRelations = relations(imageLibrary, ({ many }) => ({
  puzzleImages: many(puzzleImages),
}));
```

Update existing `puzzleImagesRelations` to include the new `one` side:

```typescript
export const puzzleImagesRelations = relations(puzzleImages, ({ one, many }) => ({
  libraryImage: one(imageLibrary, { fields: [puzzleImages.libraryImageId], references: [imageLibrary.id] }),
  games: many(games),
}));
```

This brings FK count to **4** and ORM relation mappings to **8**.

## Step 2: DDL migration -- [client.ts](src/db/client.ts)

Update the inline `CREATE TABLE puzzle_images` to include the new column:

```sql
CREATE TABLE IF NOT EXISTS puzzle_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  library_image_id INTEGER REFERENCES image_library(id),
  uri TEXT NOT NULL,
  name TEXT,
  created_at INTEGER NOT NULL
);
```

Note: `NOT NULL` is omitted in the DDL so existing rows (with NULL) don't break on app upgrade. The Drizzle schema marks it `.notNull()` for new inserts.

Add a migration function (similar pattern to `ensureGamesTimeLimitColumn`):

```typescript
function ensurePuzzleImagesLibraryColumn() {
  try {
    expoDb.execSync('ALTER TABLE puzzle_images ADD COLUMN library_image_id INTEGER REFERENCES image_library(id)');
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!/duplicate column|already exists/i.test(msg)) {
      console.warn('ensurePuzzleImagesLibraryColumn:', e);
    }
  }
}
```

Call it from `initializeDatabase` after `ensureGamesTimeLimitColumn`.

Update `mergePuzzleImagesIntoImageLibrary` to also **backfill** the FK for existing rows:

```typescript
function mergePuzzleImagesIntoImageLibrary() {
  const existingImages = db.select().from(puzzleImages).all();
  for (const img of existingImages) {
    db.insert(imageLibrary)
      .values({ imageUri: img.uri, dateAdded: img.createdAt })
      .onConflictDoNothing()
      .run();

    if (!img.libraryImageId) {
      const libRow = db.select().from(imageLibrary)
        .where(eq(imageLibrary.imageUri, img.uri)).get();
      if (libRow) {
        db.update(puzzleImages)
          .set({ libraryImageId: libRow.id })
          .where(eq(puzzleImages.id, img.id)).run();
      }
    }
  }
}
```

## Step 3: PuzzleImageRepository -- [PuzzleImageRepository.ts](src/repositories/PuzzleImageRepository.ts)

No code changes needed -- `create(data: NewPuzzleImage)` already accepts whatever fields are in the schema type. After the schema change, callers will need to pass `libraryImageId`.

## Step 4: ImageLibraryRepository -- [ImageLibraryRepository.ts](src/repositories/ImageLibraryRepository.ts)

`**insert**` -- change to return the inserted row's `id` so `startGame` can pass it to `PuzzleImageRepository.create`:

```typescript
insert(imageUri: string, dateAdded: number): number {
  const row = db.insert(imageLibrary)
    .values({ imageUri, dateAdded })
    .onConflictDoNothing()
    .returning()
    .get();
  if (row) return row.id;
  const existing = db.select().from(imageLibrary)
    .where(eq(imageLibrary.imageUri, imageUri)).get();
  return existing!.id;
}
```

`**getReferencingGameCount**` -- count how many games use this library image (through `puzzle_images`):

```typescript
getReferencingGameCount(libraryId: number): number {
  const result = db.select({ value: sql<number>`count(*)` })
    .from(games)
    .innerJoin(puzzleImages, eq(games.imageId, puzzleImages.id))
    .where(eq(puzzleImages.libraryImageId, libraryId))
    .get();
  return result?.value ?? 0;
}
```

`**deleteWithCascade**` -- delete all referencing games (via `GameRepository.deleteGame`), then delete the library row + file:

```typescript
deleteWithCascade(id: number): void {
  const refs = db.select({ gameId: games.id })
    .from(games)
    .innerJoin(puzzleImages, eq(games.imageId, puzzleImages.id))
    .where(eq(puzzleImages.libraryImageId, id))
    .all();
  for (const ref of refs) {
    GameRepository.deleteGame(ref.gameId);
  }

  const row = db.select().from(imageLibrary).where(eq(imageLibrary.id, id)).get();
  if (row) {
    try { const f = new File(row.imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }
  }
  db.delete(imageLibrary).where(eq(imageLibrary.id, id)).run();
}
```

Requires `import { File } from 'expo-file-system'` and importing `puzzleImages`, `games`, `sql` from schema/drizzle.

## Step 4b: useImageLibraryViewModel -- [useImageLibraryViewModel.ts](src/viewmodels/useImageLibraryViewModel.ts)

Add state for the confirmation modal:

```typescript
const [pendingDelete, setPendingDelete] = useState<{ id: number; gameCount: number } | null>(null);
```

`**requestDelete(id)**` -- called when user taps the delete button. Checks game count and sets modal state:

```typescript
const requestDelete = useCallback((id: number) => {
  const gameCount = ImageLibraryRepository.getReferencingGameCount(id);
  setPendingDelete({ id, gameCount });
}, []);
```

`**confirmDelete()**` -- called when user confirms in the modal:

```typescript
const confirmDelete = useCallback(() => {
  if (!pendingDelete) return;
  ImageLibraryRepository.deleteWithCascade(pendingDelete.id);
  setPendingDelete(null);
  refresh();
  Toast.show({ type: 'success', text1: 'Zdjęcie zostało usunięte' });
}, [pendingDelete, refresh]);

const cancelDelete = useCallback(() => setPendingDelete(null), []);
```

Export `pendingDelete`, `requestDelete`, `confirmDelete`, `cancelDelete`.

## Step 4c: Confirmation modal -- [ImageLibraryScreen.tsx](src/views/screens/ImageLibraryScreen.tsx)

Replace the direct `deleteImage(item.id)` call with `vm.requestDelete(item.id)`.

Add a `<Modal>` at the bottom of the screen (same styling as `CompleteModal`):

- If `pendingDelete.gameCount === 0`: "Usunąć to zdjęcie?"
- If `pendingDelete.gameCount > 0`: "To zdjęcie jest używane przez X gier. Usunięcie spowoduje również usunięcie tych gier. Kontynuować?"
- Two buttons: "Anuluj" (`outline`, calls `cancelDelete`) and "Usuń" (`destructive`, calls `confirmDelete`)

## Step 5: GameRepository.deleteGame -- [GameRepository.ts](src/repositories/GameRepository.ts)

Delete piece **files** from disk before removing DB rows, and also delete the `puzzle_images` row:

```typescript
deleteGame(id: number): void {
  const pieces = db.select().from(puzzlePieces).where(eq(puzzlePieces.gameId, id)).all();
  for (const p of pieces) {
    try { const f = new File(p.imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }
  }
  db.delete(puzzlePieces).where(eq(puzzlePieces.gameId, id)).run();

  const game = db.select().from(games).where(eq(games.id, id)).get();
  db.delete(games).where(eq(games.id, id)).run();

  if (game) {
    db.delete(puzzleImages).where(eq(puzzleImages.id, game.imageId)).run();
  }
}
```

Source file is NOT deleted here -- `image_library` still owns it.

## Step 6: useGameSettingsViewModel.startGame -- [useGameSettingsViewModel.ts](src/viewmodels/useGameSettingsViewModel.ts)

Two changes:

**a)** After `ImageLibraryRepository.insert(storedUri, Date.now())`, capture the returned `id` and pass it to `PuzzleImageRepository.create`:

```typescript
const libraryImageId = ImageLibraryRepository.insert(storedUri, Date.now());

const puzzleImage = PuzzleImageRepository.create({
  libraryImageId,
  uri: storedUri,
  name: puzzleName.trim() || null,
  createdAt: Date.now(),
});
```

**b)** After `copyNormalizedSourceForGame(imageUri)` succeeds, delete the temp normalized square (the `imageUri` state value pointing to `puzzle_square_sources/sq_*.jpg`):

```typescript
const storedUri = await copyNormalizedSourceForGame(imageUri);
try { const f = new File(imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }
```

---

## Summary of deletion behavior after changes


| Action                                    | Piece files | puzzle_pieces rows | games row | puzzle_images row | image_library row | Source file |
| ----------------------------------------- | ----------- | ------------------ | --------- | ----------------- | ----------------- | ----------- |
| Delete game                               | Deleted     | Deleted            | Deleted   | Deleted           | Kept              | Kept        |
| Delete from library (no refs)             | --          | --                 | --        | --                | Deleted           | Deleted     |
| Delete from library (has refs, confirmed) | Deleted     | Deleted            | Deleted   | Deleted           | Deleted           | Deleted     |


---

## Step 7: Thumbnails for image library -- avoid decoding 8K bitmaps

[ImageLibraryScreen.tsx](src/views/screens/ImageLibraryScreen.tsx) line 36 renders `<Image source={{ uri: item.imageUri }}>` in a 2-column grid. For bundled photos, `imageUri` points to the full 8K file in `prepared_photos/`. RN decodes the full bitmap (~256 MB per image) even though the thumbnail is ~170px wide. With 20 images this can OOM the app.

User-added images are already 900x900 (from `normalizePuzzleSourceImage`), so only bundled photos are problematic.

**Schema** -- add `thumbnailUri` column to `image_library` in [schema.ts](src/db/schema.ts):

```typescript
export const imageLibrary = sqliteTable('image_library', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  imageUri: text('image_uri').notNull().unique(),
  thumbnailUri: text('thumbnail_uri'),
  dateAdded: integer('date_added').notNull(),
  isBundled: integer('is_bundled').notNull().default(0),
});
```

**DDL migration** -- in [client.ts](src/db/client.ts), add `thumbnail_uri TEXT` to the CREATE TABLE and an ALTER TABLE migration (same pattern as other columns).

**Thumbnail generation** -- in `syncBundledPreparedPhotos` in [client.ts](src/db/client.ts), after copying each bundled photo, generate a ~300x300 thumbnail using `ImageManipulator.manipulateAsync` with `resize` and save it to a `prepared_photos_thumbs/` directory. Store the thumbnail URI in the DB:

```typescript
const thumbDir = new Directory(Paths.document, 'prepared_photos_thumbs');
thumbDir.create({ idempotent: true });
// after copying the full image:
const thumb = await ImageManipulator.manipulateAsync(
  destFile.uri,
  [{ resize: { width: 300 } }],
  { format: ImageManipulator.SaveFormat.JPEG, compress: 0.7 }
);
const thumbFile = new File(thumbDir, filename);
if (thumbFile.exists) thumbFile.delete();
new File(thumb.uri).copy(thumbFile);
// update the row:
db.update(imageLibrary)
  .set({ thumbnailUri: thumbFile.uri })
  .where(eq(imageLibrary.imageUri, destFile.uri))
  .run();
```

For user-added images, `thumbnailUri` stays `null` since the source is already 900x900.

**View** -- in [ImageLibraryScreen.tsx](src/views/screens/ImageLibraryScreen.tsx), use the thumbnail when available:

```typescript
<Image source={{ uri: item.thumbnailUri ?? item.imageUri }} style={styles.image} />
```

Same in [GalleryCard.tsx](src/views/components/GalleryCard.tsx) if needed (though game images are already 900x900).

## Step 8: Gallery -- don't load all pieces for all games

[GameRepository.ts](src/repositories/GameRepository.ts) `getAllGames` (line 62) uses `with: { pieces: true }`, loading every piece row for every game into memory. For 20 games at 6x6, that is 720 piece objects. The gallery list does not need piece data -- only the detail modal does (for placed/total counts on line 89-90 of [GameDetailModal.tsx](src/views/components/GameDetailModal.tsx)).

**GameRepository** -- add a lightweight query:

```typescript
async getAllGamesLite(): Promise<GameLite[]> {
  const result = await db.query.games.findMany({
    with: { image: true, difficulty: true },
    orderBy: [desc(games.startedAt)],
  });
  return result as GameLite[];
}
```

Add `GameLite` type (same as `GameWithRelations` but without `pieces`):

```typescript
export type GameLite = Game & {
  image: PuzzleImage;
  difficulty: DifficultyLevel;
};
```

**useGalleryViewModel** -- [useGalleryViewModel.ts](src/viewmodels/useGalleryViewModel.ts):

- `allGames` state type becomes `GameLite[]`
- `loadGames` calls `getAllGamesLite()` instead of `getAllGames()`
- `selectedGame` stays `GameWithRelations | null` (with pieces, for the modal)
- `setSelectedGame` becomes async: when user taps a card, call `GameRepository.getById(game.id)` to load the full game with pieces, then set it as selected

```typescript
const selectGame = useCallback(async (game: GameLite) => {
  const full = await GameRepository.getById(game.id);
  if (full) setSelectedGame(full);
}, []);
```

**GalleryCard** -- [GalleryCard.tsx](src/views/components/GalleryCard.tsx): update the `GameWithRelations` type to `GameLite` (remove `pieces` from the type since the card doesn't use them).

**GalleryScreen** -- [GalleryScreen.tsx](src/views/screens/GalleryScreen.tsx): pass `vm.selectGame` instead of inline `vm.setSelectedGame`.

## Step 9: Clean up abandoned temp squares -- [useGameSettingsViewModel.ts](src/viewmodels/useGameSettingsViewModel.ts)

When the user picks an image, `prepareImageFromRawUri` calls `normalizePuzzleSourceImage` which creates `puzzle_square_sources/sq_*.jpg`. If the user picks another image or leaves the screen without starting a game, the old file stays forever.

**On re-pick** -- before setting the new URI, delete the old temp square if one exists:

```typescript
const prepareImageFromRawUri = useCallback(async (rawUri: string) => {
  setIsPreparingImage(true);
  try {
    const normalized = await normalizePuzzleSourceImage(rawUri);
    // delete the previous temp square if any
    if (imageUri) {
      try { const f = new File(imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }
    }
    setImageUri(normalized);
  } catch (e) {
    // ... existing error handling
  } finally {
    setIsPreparingImage(false);
  }
}, [imageUri]);
```

Note: `imageUri` is added to the dependency array of `useCallback`.

**On unmount** -- use a cleanup ref to delete the temp square if the user leaves the screen without starting a game. Use a ref to track the current URI (since cleanup runs on unmount):

```typescript
const imageUriRef = useRef(imageUri);
imageUriRef.current = imageUri;

useEffect(() => {
  return () => {
    const uri = imageUriRef.current;
    if (uri) {
      try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* ignore */ }
    }
  };
}, []);
```

This only fires when the ViewModel unmounts (user navigates away). If `startGame` was called, Step 6 already deleted the temp square, so the ref would point to a nonexistent file -- the `if (f.exists)` guard handles that.

## Step 10: Delete orphaned storedUri on early return -- [useGameSettingsViewModel.ts](src/viewmodels/useGameSettingsViewModel.ts)

In `startGame`, `copyNormalizedSourceForGame(imageUri)` creates a file in `custom_photos/`. If the difficulty check fails right after (line 84-87 returns `null` early), the file is orphaned -- no DB entry references it.

Move `copyNormalizedSourceForGame` to after the difficulty check, or delete the file on early return:

```typescript
const storedUri = await copyNormalizedSourceForGame(imageUri);
// delete temp square (Step 6)
try { const f = new File(imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }

const difficulty = DifficultyLevelRepository.getByGridSize(gridSize);
if (!difficulty) {
  // clean up the just-created file
  try { const f = new File(storedUri); if (f.exists) f.delete(); } catch { /* ignore */ }
  Toast.show({ type: 'error', text1: 'Nieprawidłowy poziom trudności' });
  return null;
}
```

Also add `storedUri` cleanup in the `catch` block (error rollback), after the existing `deleteGame`/`deleteById` calls:

```typescript
} catch (error) {
  if (gameId !== null) GameRepository.deleteGame(gameId);
  if (puzzleImageId !== null) PuzzleImageRepository.deleteById(puzzleImageId);
  // storedUri file may have been created but not yet owned by image_library
  try { const f = new File(storedUri); if (f.exists) f.delete(); } catch { /* ignore */ }
  // ...
}
```

Note: if `ImageLibraryRepository.insert` already succeeded, `deleteWithCascade` (via `deleteGame`) would handle it. But if the error happened before the library insert, this ensures the file doesn't leak.

## Step 11: Clean up stale thumbnails -- [client.ts](src/db/client.ts)

The existing `syncBundledPreparedPhotos` already cleans up stale bundled photos (files + DB rows) when a bundled image is removed from the asset bundle. Step 7 adds a `prepared_photos_thumbs/` directory, but its stale files wouldn't be cleaned.

Add parallel cleanup in the existing stale-file loop:

```typescript
// after deleting stale bundled rows (existing code):
db.delete(imageLibrary).where(eq(imageLibrary.id, row.id)).run();

// also delete the thumbnail for this row:
if (row.thumbnailUri) {
  try { const f = new File(row.thumbnailUri); if (f.exists) f.delete(); } catch { /* ignore */ }
}
```

And in the filesystem sweep at the end, also sweep `prepared_photos_thumbs/`:

```typescript
const thumbDir = new Directory(Paths.document, 'prepared_photos_thumbs');
try {
  for (const item of thumbDir.list()) {
    if (item instanceof File) {
      const n = basenameFromFileUri(item.uri);
      if (!allowedNames.has(n)) {
        item.delete();
      }
    }
  }
} catch { /* ignore if dir doesn't exist yet */ }
```

Also update `deleteWithCascade` in `ImageLibraryRepository` to delete the thumbnail file alongside the source file:

```typescript
if (row) {
  try { const f = new File(row.imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }
  if (row.thumbnailUri) {
    try { const f = new File(row.thumbnailUri); if (f.exists) f.delete(); } catch { /* ignore */ }
  }
}
```
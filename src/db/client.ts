import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { count, eq } from 'drizzle-orm';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as schema from './schema';
import { difficultyLevels, imageLibrary, puzzleImages } from './schema';

const preparedPhotosCtx = require.context(
  '../../assets/prepared_photos',
  false,
  /\.(png|jpe?g)$/i,
);

const expoDb = openDatabaseSync('puzzle_game.db');
expoDb.execSync('PRAGMA journal_mode = WAL;');
expoDb.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(expoDb, { schema });

function ensureGamesTimeLimitColumn() {
  try {
    expoDb.execSync('ALTER TABLE games ADD COLUMN time_limit_seconds INTEGER');
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!/duplicate column|already exists/i.test(msg)) {
      console.warn('ensureGamesTimeLimitColumn:', e);
    }
  }
}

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

function ensureImageLibraryThumbnailColumn() {
  try {
    expoDb.execSync('ALTER TABLE image_library ADD COLUMN thumbnail_uri TEXT');
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!/duplicate column|already exists/i.test(msg)) {
      console.warn('ensureImageLibraryThumbnailColumn:', e);
    }
  }
}

export async function initializeDatabase() {
  expoDb.execSync(`
    CREATE TABLE IF NOT EXISTS difficulty_levels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      grid_size INTEGER NOT NULL,
      label TEXT NOT NULL,
      piece_count INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS puzzle_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      library_image_id INTEGER REFERENCES image_library(id),
      uri TEXT NOT NULL,
      name TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_id INTEGER NOT NULL REFERENCES puzzle_images(id),
      difficulty_id INTEGER NOT NULL REFERENCES difficulty_levels(id),
      name TEXT,
      time_limit_seconds INTEGER,
      status TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      completed_at INTEGER,
      elapsed_time_seconds INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS puzzle_pieces (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES games(id),
      correct_position INTEGER NOT NULL,
      current_position INTEGER,
      grid_x INTEGER NOT NULL,
      grid_y INTEGER NOT NULL,
      image_uri TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS image_library (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_uri TEXT NOT NULL UNIQUE,
      thumbnail_uri TEXT,
      date_added INTEGER NOT NULL,
      is_bundled INTEGER NOT NULL DEFAULT 0
    );
  `);

  ensureGamesTimeLimitColumn();
  ensurePuzzleImagesLibraryColumn();
  ensureImageLibraryThumbnailColumn();

  seedDifficultyLevels();
  mergePuzzleImagesIntoImageLibrary();
}

function seedDifficultyLevels() {
  const existing = db.select({ value: count() }).from(difficultyLevels).get();
  if (existing && existing.value > 0) return;

  db.insert(difficultyLevels).values([
    { gridSize: 3, label: '3x3 (9 kawałków - łatwy)', pieceCount: 9 },
    { gridSize: 4, label: '4x4 (16 kawałków - średni)', pieceCount: 16 },
    { gridSize: 5, label: '5x5 (25 kawałków - trudny)', pieceCount: 25 },
    { gridSize: 6, label: '6x6 (36 kawałków - bardzo trudny)', pieceCount: 36 },
  ]).run();
}

function basenameFromFileUri(uri: string): string {
  const raw = uri.split('/').pop()?.split('?')[0] ?? '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const DOWNLOAD_TIMEOUT_MS = 120_000;

/**
 * Zdjęcia z assets/prepared_photos — nie wywoływać przed pokazaniem UI (duże pliki = długi start).
 * Nie kasuje całego katalogu przy każdym starcie (to blokowało aplikację przy wielu dużych JPEG-ach).
 */
export async function syncBundledPreparedPhotos(): Promise<void> {
  const destDir = new Directory(Paths.document, 'prepared_photos');
  destDir.create({ idempotent: true });
  const thumbDir = new Directory(Paths.document, 'prepared_photos_thumbs');
  thumbDir.create({ idempotent: true });

  const keys = preparedPhotosCtx.keys();
  const allowedNames = new Set(keys.map((k) => k.replace(/^\.\//, '')));

  for (const key of keys) {
    try {
      const asset = Asset.fromModule(preparedPhotosCtx(key));
      await Promise.race([
        asset.downloadAsync(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('downloadAsync timeout')), DOWNLOAD_TIMEOUT_MS)
        ),
      ]);
      if (!asset.localUri) continue;

      const filename = key.replace(/^\.\//, '');
      const destFile = new File(destDir, filename);
      if (destFile.exists) {
        destFile.delete();
      }
      new File(asset.localUri).copy(destFile);

      db.insert(imageLibrary)
        .values({ imageUri: destFile.uri, dateAdded: 0, isBundled: 1 })
        .onConflictDoNothing()
        .run();

      const existing = db.select().from(imageLibrary)
        .where(eq(imageLibrary.imageUri, destFile.uri)).get();
      if (existing && !existing.thumbnailUri) {
        try {
          const thumb = await ImageManipulator.manipulateAsync(
            destFile.uri,
            [{ resize: { width: 300 } }],
            { format: ImageManipulator.SaveFormat.JPEG, compress: 0.7 }
          );
          const thumbFile = new File(thumbDir, filename);
          if (thumbFile.exists) thumbFile.delete();
          new File(thumb.uri).copy(thumbFile);
          db.update(imageLibrary)
            .set({ thumbnailUri: thumbFile.uri })
            .where(eq(imageLibrary.id, existing.id))
            .run();
        } catch (thumbErr) {
          console.warn('thumbnail generation failed:', filename, thumbErr);
        }
      }
    } catch (e) {
      console.warn('syncBundledPreparedPhotos:', key, e);
    }
  }

  const bundledRows = db.select().from(imageLibrary).where(eq(imageLibrary.isBundled, 1)).all();
  for (const row of bundledRows) {
    const name = basenameFromFileUri(row.imageUri);
    if (!allowedNames.has(name)) {
      try {
        const f = new File(row.imageUri);
        if (f.exists) f.delete();
      } catch {
        /* ignore */
      }
      if (row.thumbnailUri) {
        try { const f = new File(row.thumbnailUri); if (f.exists) f.delete(); } catch { /* ignore */ }
      }
      db.delete(imageLibrary).where(eq(imageLibrary.id, row.id)).run();
    }
  }

  try {
    for (const item of destDir.list()) {
      if (item instanceof File) {
        const n = basenameFromFileUri(item.uri);
        if (!allowedNames.has(n)) {
          item.delete();
        }
      }
    }
  } catch (e) {
    console.warn('syncBundledPreparedPhotos cleanup:', e);
  }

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
}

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

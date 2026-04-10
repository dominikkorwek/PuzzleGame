import { count, eq } from 'drizzle-orm';
import { db } from './connection';
import { difficultyLevels, imageLibrary, puzzleImages } from './schema';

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

export function seed() {
  seedDifficultyLevels();
  mergePuzzleImagesIntoImageLibrary();
}

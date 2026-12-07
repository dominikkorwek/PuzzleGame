import { eq, desc, sql } from 'drizzle-orm';
import { File } from 'expo-file-system';
import { db } from '../db/connection';
import { imageLibrary, ImageLibraryEntry, puzzleImages, games } from '../db/schema';
import { GameRepository } from './GameRepository';

export const ImageLibraryRepository = {
  getAll(): ImageLibraryEntry[] {
    const rows = db
      .select()
      .from(imageLibrary)
      .orderBy(desc(imageLibrary.dateAdded))
      .all();
    // Usuń wpisy wskazujące na pliki, których już nie ma (np. po nieudanej grze).
    return rows.filter((row) => {
      const isLocalFile = row.imageUri.startsWith('file://') || row.imageUri.startsWith('/');
      if (!isLocalFile) return true;
      let exists = true;
      try {
        exists = new File(row.imageUri).exists;
      } catch {
        exists = false;
      }
      if (!exists) {
        const refs = db.select({ value: sql<number>`count(*)` })
          .from(puzzleImages)
          .where(eq(puzzleImages.libraryImageId, row.id))
          .get();
        if ((refs?.value ?? 0) === 0) {
          db.delete(imageLibrary).where(eq(imageLibrary.id, row.id)).run();
        }
      }
      return exists;
    });
  },

  getByUri(uri: string): ImageLibraryEntry | undefined {
    return db
      .select()
      .from(imageLibrary)
      .where(eq(imageLibrary.imageUri, uri))
      .get();
  },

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
  },

  getReferencingGameCount(libraryId: number): number {
    const result = db.select({ value: sql<number>`count(*)` })
      .from(games)
      .innerJoin(puzzleImages, eq(games.imageId, puzzleImages.id))
      .where(eq(puzzleImages.libraryImageId, libraryId))
      .get();
    return result?.value ?? 0;
  },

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
      if (row.thumbnailUri) {
        try { const f = new File(row.thumbnailUri); if (f.exists) f.delete(); } catch { /* ignore */ }
      }
    }
    db.delete(imageLibrary).where(eq(imageLibrary.id, id)).run();
  },

  deleteById(id: number): void {
    db.delete(imageLibrary).where(eq(imageLibrary.id, id)).run();
  },
};

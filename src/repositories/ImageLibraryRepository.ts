import { eq, desc } from 'drizzle-orm';
import { db } from '../db/client';
import { imageLibrary, ImageLibraryEntry } from '../db/schema';

export const ImageLibraryRepository = {
  getAll(): ImageLibraryEntry[] {
    return db
      .select()
      .from(imageLibrary)
      .orderBy(desc(imageLibrary.dateAdded))
      .all();
  },

  getByUri(uri: string): ImageLibraryEntry | undefined {
    return db
      .select()
      .from(imageLibrary)
      .where(eq(imageLibrary.imageUri, uri))
      .get();
  },

  insert(imageUri: string, dateAdded: number): void {
    db.insert(imageLibrary)
      .values({ imageUri, dateAdded })
      .onConflictDoNothing()
      .run();
  },

  deleteById(id: number): void {
    db.delete(imageLibrary).where(eq(imageLibrary.id, id)).run();
  },
};

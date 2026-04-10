import { eq } from 'drizzle-orm';
import { db } from '../db/connection';
import { puzzleImages, NewPuzzleImage, PuzzleImage } from '../db/schema';

export const PuzzleImageRepository = {
  create(data: NewPuzzleImage): PuzzleImage {
    return db.insert(puzzleImages).values(data).returning().get();
  },

  getById(id: number): PuzzleImage | undefined {
    return db.select().from(puzzleImages).where(eq(puzzleImages.id, id)).get();
  },

  getAll(): PuzzleImage[] {
    return db.select().from(puzzleImages).all();
  },

  deleteById(id: number): void {
    db.delete(puzzleImages).where(eq(puzzleImages.id, id)).run();
  },
};

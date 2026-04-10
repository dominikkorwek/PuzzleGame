import { eq } from 'drizzle-orm';
import { db } from '../db/connection';
import { difficultyLevels, DifficultyLevel } from '../db/schema';

export const DifficultyLevelRepository = {
  getAll(): DifficultyLevel[] {
    return db.select().from(difficultyLevels).all();
  },

  getByGridSize(gridSize: number): DifficultyLevel | undefined {
    return db.select().from(difficultyLevels).where(eq(difficultyLevels.gridSize, gridSize)).get();
  },

  getById(id: number): DifficultyLevel | undefined {
    return db.select().from(difficultyLevels).where(eq(difficultyLevels.id, id)).get();
  },
};

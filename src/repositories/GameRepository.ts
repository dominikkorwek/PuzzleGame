import { eq, desc, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { games, puzzlePieces, difficultyLevels, puzzleImages, NewGame, Game, PuzzlePiece, PuzzleImage, DifficultyLevel } from '../db/schema';
import { PuzzlePieceRepository } from './PuzzlePieceRepository';

export type GameWithRelations = Game & {
  image: PuzzleImage;
  difficulty: DifficultyLevel;
  pieces: PuzzlePiece[];
};

export const GameRepository = {
  create(data: NewGame): Game {
    return db.insert(games).values(data).returning().get();
  },

  update(id: number, data: Partial<NewGame>): void {
    db.update(games).set(data).where(eq(games.id, id)).run();
  },

  /** Kawałki z powrotem do tacki, czas 0, status ponownie w toku (po limicie lub reset z gry). */
  restartSession(gameId: number): void {
    PuzzlePieceRepository.resetPositions(gameId);
    db.update(games)
      .set({ elapsedTimeSeconds: 0, status: 'in_progress' })
      .where(eq(games.id, gameId))
      .run();
  },

  async getById(id: number): Promise<GameWithRelations | undefined> {
    const result = await db.query.games.findFirst({
      where: eq(games.id, id),
      with: { image: true, difficulty: true, pieces: true },
    });
    if (!result) return undefined;

    /** Pełny wiersz z `games` — relacyjne findFirst potrafi nie zwracać części pól (np. time_limit_seconds). */
    const baseRow = db.select().from(games).where(eq(games.id, id)).get();
    if (!baseRow) return undefined;

    return { ...result, ...baseRow } as GameWithRelations;
  },

  async getInProgress(): Promise<GameWithRelations | undefined> {
    const result = await db.query.games.findFirst({
      where: eq(games.status, 'in_progress'),
      with: { image: true, difficulty: true, pieces: true },
      orderBy: [desc(games.startedAt)],
    });
    return result as GameWithRelations | undefined;
  },

  async getCompleted(): Promise<GameWithRelations[]> {
    const result = await db.query.games.findMany({
      where: eq(games.status, 'completed'),
      with: { image: true, difficulty: true, pieces: true },
      orderBy: [desc(games.completedAt)],
    });
    return result as GameWithRelations[];
  },

  async getAllGames(): Promise<GameWithRelations[]> {
    const result = await db.query.games.findMany({
      with: { image: true, difficulty: true, pieces: true },
      orderBy: [desc(games.startedAt)],
    });
    return result as GameWithRelations[];
  },

  deleteGame(id: number): void {
    db.delete(puzzlePieces).where(eq(puzzlePieces.gameId, id)).run();
    db.delete(games).where(eq(games.id, id)).run();
  },

  getCompletedCount(): number {
    const result = db
      .select({ value: sql<number>`count(*)` })
      .from(games)
      .where(eq(games.status, 'completed'))
      .get();
    return result?.value ?? 0;
  },

  getTotalPlayTime(): number {
    const result = db
      .select({ value: sql<number>`coalesce(sum(${games.elapsedTimeSeconds}), 0)` })
      .from(games)
      .where(eq(games.status, 'completed'))
      .get();
    return result?.value ?? 0;
  },
};

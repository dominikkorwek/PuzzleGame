import { eq } from 'drizzle-orm';
import { db } from '../db/connection';
import { puzzlePieces, NewPuzzlePiece, PuzzlePiece } from '../db/schema';

export const PuzzlePieceRepository = {
  createBatch(pieces: NewPuzzlePiece[]): void {
    if (pieces.length === 0) return;
    db.insert(puzzlePieces).values(pieces).run();
  },

  getByGameId(gameId: number): PuzzlePiece[] {
    return db.select().from(puzzlePieces).where(eq(puzzlePieces.gameId, gameId)).all();
  },

  updatePosition(pieceId: number, currentPosition: number | null): void {
    db.update(puzzlePieces)
      .set({ currentPosition })
      .where(eq(puzzlePieces.id, pieceId))
      .run();
  },

  resetPositions(gameId: number): void {
    db.update(puzzlePieces)
      .set({ currentPosition: null })
      .where(eq(puzzlePieces.gameId, gameId))
      .run();
  },
};

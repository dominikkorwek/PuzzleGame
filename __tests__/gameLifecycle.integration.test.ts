jest.mock('expo-image-manipulator', () => ({}));
jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({ exists: false, delete: jest.fn() })),
  Directory: jest.fn(),
  Paths: { cache: '/tmp', document: '/tmp' },
}));
jest.mock('../src/utils/imagePreprocess', () => ({
  getImageDimensions: jest.fn(),
  downscaleImageUriIfLarge: jest.fn(),
}));
jest.mock('../src/db/connection', () => require('./helpers/testDb'));

import { createTables, clearAllTables, closeSqlite, db } from './helpers/testDb';
import { seed } from '../src/db/seed';
import { GameRepository } from '../src/repositories/GameRepository';
import { PuzzlePieceRepository } from '../src/repositories/PuzzlePieceRepository';
import { PuzzleImageRepository } from '../src/repositories/PuzzleImageRepository';
import { ImageLibraryRepository } from '../src/repositories/ImageLibraryRepository';
import { DifficultyLevelRepository } from '../src/repositories/DifficultyLevelRepository';
import { checkIfComplete } from '../src/utils/puzzleGenerator';
import * as schema from '../src/db/schema';

beforeAll(() => createTables());
afterEach(() => clearAllTables());
afterAll(() => closeSqlite());

describe('Game lifecycle integration', () => {
  it('full game flow: create, play, complete, verify stats, restart second, delete first', async () => {
    seed();
    const diff = DifficultyLevelRepository.getByGridSize(3)!;
    const libId = ImageLibraryRepository.insert('file:///photo1.jpg', Date.now());
    const img1 = PuzzleImageRepository.create({
      libraryImageId: libId, uri: 'file:///puzzle1.jpg', createdAt: Date.now(),
    });
    const game1 = GameRepository.create({
      imageId: img1.id, difficultyId: diff.id,
      status: 'in_progress', startedAt: Date.now(), elapsedTimeSeconds: 0,
    });

    PuzzlePieceRepository.createBatch([
      { gameId: game1.id, correctPosition: 0, currentPosition: null, gridX: 0, gridY: 0, imageUri: 'p0.jpg' },
      { gameId: game1.id, correctPosition: 1, currentPosition: null, gridX: 1, gridY: 0, imageUri: 'p1.jpg' },
      { gameId: game1.id, correctPosition: 2, currentPosition: null, gridX: 0, gridY: 1, imageUri: 'p2.jpg' },
      { gameId: game1.id, correctPosition: 3, currentPosition: null, gridX: 1, gridY: 1, imageUri: 'p3.jpg' },
    ]);

    const pieces = PuzzlePieceRepository.getByGameId(game1.id);
    for (const p of pieces) {
      PuzzlePieceRepository.updatePosition(p.id, p.correctPosition);
    }

    const afterPlace = PuzzlePieceRepository.getByGameId(game1.id);
    expect(checkIfComplete(afterPlace)).toBe(true);

    const elapsed = 45;
    GameRepository.update(game1.id, {
      status: 'completed', completedAt: Date.now(), elapsedTimeSeconds: elapsed,
    });

    expect(GameRepository.getCompletedCount()).toBe(1);
    expect(GameRepository.getTotalPlayTime()).toBe(elapsed);

    const libId2 = ImageLibraryRepository.insert('file:///photo2.jpg', Date.now());
    const img2 = PuzzleImageRepository.create({
      libraryImageId: libId2, uri: 'file:///puzzle2.jpg', createdAt: Date.now(),
    });
    const game2 = GameRepository.create({
      imageId: img2.id, difficultyId: diff.id,
      status: 'in_progress', startedAt: Date.now(), elapsedTimeSeconds: 30,
    });
    PuzzlePieceRepository.createBatch([
      { gameId: game2.id, correctPosition: 0, currentPosition: 0, gridX: 0, gridY: 0, imageUri: 'q0.jpg' },
    ]);

    GameRepository.restartSession(game2.id);

    const restarted = await GameRepository.getById(game2.id);
    expect(restarted!.elapsedTimeSeconds).toBe(0);
    expect(restarted!.status).toBe('in_progress');
    expect(restarted!.pieces.every((p) => p.currentPosition === null)).toBe(true);

    GameRepository.deleteGame(game1.id);

    expect(db.select().from(schema.games).all()).toHaveLength(1);
    expect(db.select().from(schema.games).all()[0].id).toBe(game2.id);

    const game2Full = await GameRepository.getById(game2.id);
    expect(game2Full).toBeDefined();
  });
});

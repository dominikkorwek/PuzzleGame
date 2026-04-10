jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({ exists: false, delete: jest.fn() })),
  Directory: jest.fn(),
  Paths: { cache: '/tmp', document: '/tmp' },
}));
jest.mock('../src/db/connection', () => require('./helpers/testDb'));

import { createTables, clearAllTables, closeSqlite, db } from './helpers/testDb';
import { GameRepository } from '../src/repositories/GameRepository';
import { PuzzlePieceRepository } from '../src/repositories/PuzzlePieceRepository';
import * as schema from '../src/db/schema';

function seedDifficulty(gridSize = 3) {
  return db.insert(schema.difficultyLevels).values({
    gridSize, label: `${gridSize}x${gridSize}`, pieceCount: gridSize * gridSize,
  }).returning().get();
}

function seedLibraryImage(uri = 'file:///test/lib.jpg') {
  return db.insert(schema.imageLibrary).values({
    imageUri: uri, dateAdded: Date.now(),
  }).returning().get();
}

function seedPuzzleImage(libraryImageId: number) {
  return db.insert(schema.puzzleImages).values({
    libraryImageId, uri: 'file:///test/puzzle.jpg', createdAt: Date.now(),
  }).returning().get();
}

function seedFullGame(overrides: Partial<schema.NewGame> = {}) {
  const diff = seedDifficulty();
  const lib = seedLibraryImage(`file:///img_${Date.now()}_${Math.random()}.jpg`);
  const img = seedPuzzleImage(lib.id);
  const game = GameRepository.create({
    imageId: img.id,
    difficultyId: diff.id,
    status: 'in_progress',
    startedAt: Date.now(),
    elapsedTimeSeconds: 0,
    ...overrides,
  });
  return { diff, lib, img, game };
}

beforeAll(() => createTables());
afterEach(() => clearAllTables());
afterAll(() => closeSqlite());

describe('GameRepository', () => {
  it('creates a game and retrieves it with relations', async () => {
    const { game, diff, img } = seedFullGame();

    const found = await GameRepository.getById(game.id);

    expect(found).toBeDefined();
    expect(found!.id).toBe(game.id);
    expect(found!.difficulty.gridSize).toBe(diff.gridSize);
    expect(found!.image.id).toBe(img.id);
    expect(found!.pieces).toEqual([]);
  });

  it('filters in_progress and completed games', async () => {
    seedFullGame({ status: 'in_progress' });
    seedFullGame({ status: 'completed', completedAt: Date.now(), elapsedTimeSeconds: 120 });

    const inProgress = await GameRepository.getInProgress();
    const completed = await GameRepository.getCompleted();

    expect(inProgress).toBeDefined();
    expect(inProgress!.status).toBe('in_progress');
    expect(completed).toHaveLength(1);
    expect(completed[0].status).toBe('completed');
  });

  it('restartSession resets elapsed time and piece positions', () => {
    const { game } = seedFullGame({ elapsedTimeSeconds: 300 });
    PuzzlePieceRepository.createBatch([
      { gameId: game.id, correctPosition: 0, currentPosition: 0, gridX: 0, gridY: 0, imageUri: 'a.jpg' },
      { gameId: game.id, correctPosition: 1, currentPosition: 1, gridX: 1, gridY: 0, imageUri: 'b.jpg' },
    ]);

    GameRepository.restartSession(game.id);

    const updated = db.select().from(schema.games).all()[0];
    expect(updated.elapsedTimeSeconds).toBe(0);
    expect(updated.status).toBe('in_progress');

    const pieces = PuzzlePieceRepository.getByGameId(game.id);
    expect(pieces.every((p) => p.currentPosition === null)).toBe(true);
  });

  it('getCompletedCount and getTotalPlayTime return correct aggregates', () => {
    seedFullGame({ status: 'completed', completedAt: Date.now(), elapsedTimeSeconds: 60 });
    seedFullGame({ status: 'completed', completedAt: Date.now(), elapsedTimeSeconds: 90 });
    seedFullGame({ status: 'in_progress' });

    expect(GameRepository.getCompletedCount()).toBe(2);
    expect(GameRepository.getTotalPlayTime()).toBe(150);
  });

  it('deleteGame removes the game, its pieces, and its puzzle image', () => {
    const { game, img } = seedFullGame();
    PuzzlePieceRepository.createBatch([
      { gameId: game.id, correctPosition: 0, currentPosition: null, gridX: 0, gridY: 0, imageUri: 'a.jpg' },
    ]);

    GameRepository.deleteGame(game.id);

    expect(db.select().from(schema.games).all()).toHaveLength(0);
    expect(db.select().from(schema.puzzlePieces).all()).toHaveLength(0);
    expect(db.select().from(schema.puzzleImages).all()).toHaveLength(0);
  });
});

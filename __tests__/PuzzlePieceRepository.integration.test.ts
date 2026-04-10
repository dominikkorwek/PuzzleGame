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
import { PuzzlePieceRepository } from '../src/repositories/PuzzlePieceRepository';
import { GameRepository } from '../src/repositories/GameRepository';
import { checkIfComplete } from '../src/utils/puzzleGenerator';
import * as schema from '../src/db/schema';

let gameId: number;

function setupGame() {
  const diff = db.insert(schema.difficultyLevels).values({
    gridSize: 3, label: '3x3', pieceCount: 9,
  }).returning().get();
  const lib = db.insert(schema.imageLibrary).values({
    imageUri: 'file:///test/lib.jpg', dateAdded: Date.now(),
  }).returning().get();
  const img = db.insert(schema.puzzleImages).values({
    libraryImageId: lib.id, uri: 'file:///test/puzzle.jpg', createdAt: Date.now(),
  }).returning().get();
  const game = GameRepository.create({
    imageId: img.id, difficultyId: diff.id,
    status: 'in_progress', startedAt: Date.now(), elapsedTimeSeconds: 0,
  });
  return game.id;
}

function makePieces(gId: number, count: number): schema.NewPuzzlePiece[] {
  const gridSize = Math.ceil(Math.sqrt(count));
  return Array.from({ length: count }, (_, i) => ({
    gameId: gId,
    correctPosition: i,
    currentPosition: null,
    gridX: i % gridSize,
    gridY: Math.floor(i / gridSize),
    imageUri: `piece_${i}.jpg`,
  }));
}

beforeAll(() => createTables());
afterEach(() => clearAllTables());
afterAll(() => closeSqlite());

beforeEach(() => {
  gameId = setupGame();
});

describe('PuzzlePieceRepository + checkIfComplete', () => {
  it('createBatch inserts all pieces and getByGameId retrieves them', () => {
    PuzzlePieceRepository.createBatch(makePieces(gameId, 9));

    const pieces = PuzzlePieceRepository.getByGameId(gameId);
    expect(pieces).toHaveLength(9);
    expect(pieces.every((p) => p.currentPosition === null)).toBe(true);
  });

  it('updatePosition persists the new position', () => {
    PuzzlePieceRepository.createBatch(makePieces(gameId, 4));
    const pieces = PuzzlePieceRepository.getByGameId(gameId);

    PuzzlePieceRepository.updatePosition(pieces[0].id, 0);

    const updated = PuzzlePieceRepository.getByGameId(gameId);
    const moved = updated.find((p) => p.id === pieces[0].id)!;
    expect(moved.currentPosition).toBe(0);
  });

  it('checkIfComplete returns true when all pieces are correctly placed', () => {
    PuzzlePieceRepository.createBatch(makePieces(gameId, 4));
    const pieces = PuzzlePieceRepository.getByGameId(gameId);

    for (const p of pieces) {
      PuzzlePieceRepository.updatePosition(p.id, p.correctPosition);
    }

    const result = PuzzlePieceRepository.getByGameId(gameId);
    expect(checkIfComplete(result)).toBe(true);
  });

  it('checkIfComplete returns false when one piece is misplaced', () => {
    PuzzlePieceRepository.createBatch(makePieces(gameId, 4));
    const pieces = PuzzlePieceRepository.getByGameId(gameId);

    for (const p of pieces) {
      PuzzlePieceRepository.updatePosition(p.id, p.correctPosition);
    }
    PuzzlePieceRepository.updatePosition(pieces[0].id, pieces[1].correctPosition);
    PuzzlePieceRepository.updatePosition(pieces[1].id, pieces[0].correctPosition);

    const result = PuzzlePieceRepository.getByGameId(gameId);
    expect(checkIfComplete(result)).toBe(false);
  });

  it('resetPositions sets all currentPosition to null', () => {
    PuzzlePieceRepository.createBatch(makePieces(gameId, 4));
    const pieces = PuzzlePieceRepository.getByGameId(gameId);
    for (const p of pieces) {
      PuzzlePieceRepository.updatePosition(p.id, p.correctPosition);
    }

    PuzzlePieceRepository.resetPositions(gameId);

    const result = PuzzlePieceRepository.getByGameId(gameId);
    expect(result.every((p) => p.currentPosition === null)).toBe(true);
  });
});

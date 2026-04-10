jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({ exists: false, delete: jest.fn() })),
  Directory: jest.fn(),
  Paths: { cache: '/tmp', document: '/tmp' },
}));
jest.mock('../src/db/connection', () => require('./helpers/testDb'));

import { createTables, clearAllTables, closeSqlite, db } from './helpers/testDb';
import { ImageLibraryRepository } from '../src/repositories/ImageLibraryRepository';
import { GameRepository } from '../src/repositories/GameRepository';
import { PuzzlePieceRepository } from '../src/repositories/PuzzlePieceRepository';
import * as schema from '../src/db/schema';

function seedDifficulty() {
  return db.insert(schema.difficultyLevels).values({
    gridSize: 3, label: '3x3', pieceCount: 9,
  }).returning().get();
}

beforeAll(() => createTables());
afterEach(() => clearAllTables());
afterAll(() => closeSqlite());

describe('ImageLibraryRepository', () => {
  it('insert returns a new ID and conflict returns the same ID', () => {
    const id1 = ImageLibraryRepository.insert('file:///photo.jpg', 1000);
    const id2 = ImageLibraryRepository.insert('file:///photo.jpg', 2000);

    expect(id1).toBeGreaterThan(0);
    expect(id2).toBe(id1);
  });

  it('getAll returns entries ordered by dateAdded descending', () => {
    ImageLibraryRepository.insert('file:///old.jpg', 100);
    ImageLibraryRepository.insert('file:///new.jpg', 200);

    const all = ImageLibraryRepository.getAll();
    expect(all).toHaveLength(2);
    expect(all[0].imageUri).toBe('file:///new.jpg');
    expect(all[1].imageUri).toBe('file:///old.jpg');
  });

  it('getReferencingGameCount returns correct count via join', () => {
    const libId = ImageLibraryRepository.insert('file:///photo.jpg', 1000);
    const diff = seedDifficulty();
    const img = db.insert(schema.puzzleImages).values({
      libraryImageId: libId, uri: 'file:///puzzle.jpg', createdAt: Date.now(),
    }).returning().get();

    GameRepository.create({
      imageId: img.id, difficultyId: diff.id,
      status: 'in_progress', startedAt: Date.now(), elapsedTimeSeconds: 0,
    });

    expect(ImageLibraryRepository.getReferencingGameCount(libId)).toBe(1);
  });

  it('deleteWithCascade removes library entry, games, pieces, and puzzle images', () => {
    const libId = ImageLibraryRepository.insert('file:///photo.jpg', 1000);
    const diff = seedDifficulty();
    const img = db.insert(schema.puzzleImages).values({
      libraryImageId: libId, uri: 'file:///puzzle.jpg', createdAt: Date.now(),
    }).returning().get();
    const game = GameRepository.create({
      imageId: img.id, difficultyId: diff.id,
      status: 'in_progress', startedAt: Date.now(), elapsedTimeSeconds: 0,
    });
    PuzzlePieceRepository.createBatch([{
      gameId: game.id, correctPosition: 0, currentPosition: null,
      gridX: 0, gridY: 0, imageUri: 'piece.jpg',
    }]);

    ImageLibraryRepository.deleteWithCascade(libId);

    expect(db.select().from(schema.imageLibrary).all()).toHaveLength(0);
    expect(db.select().from(schema.games).all()).toHaveLength(0);
    expect(db.select().from(schema.puzzlePieces).all()).toHaveLength(0);
    expect(db.select().from(schema.puzzleImages).all()).toHaveLength(0);
  });
});

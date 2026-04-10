jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({ exists: false, delete: jest.fn() })),
  Directory: jest.fn(),
  Paths: { cache: '/tmp', document: '/tmp' },
}));
jest.mock('../src/db/connection', () => require('./helpers/testDb'));

import { createTables, clearAllTables, closeSqlite, db } from './helpers/testDb';
import { seed } from '../src/db/seed';
import { DifficultyLevelRepository } from '../src/repositories/DifficultyLevelRepository';
import * as schema from '../src/db/schema';

beforeAll(() => createTables());
afterEach(() => clearAllTables());
afterAll(() => closeSqlite());

describe('initializeDatabase (migration + seed)', () => {
  it('seed inserts exactly 4 difficulty levels', () => {
    seed();

    const all = DifficultyLevelRepository.getAll();
    expect(all).toHaveLength(4);
  });

  it('getByGridSize returns correct labels and piece counts', () => {
    seed();

    const easy = DifficultyLevelRepository.getByGridSize(3);
    expect(easy).toBeDefined();
    expect(easy!.label).toContain('3x3');
    expect(easy!.pieceCount).toBe(9);

    const expert = DifficultyLevelRepository.getByGridSize(6);
    expect(expert).toBeDefined();
    expect(expert!.label).toContain('6x6');
    expect(expert!.pieceCount).toBe(36);
  });

  it('running seed twice is idempotent', () => {
    seed();
    seed();

    const all = DifficultyLevelRepository.getAll();
    expect(all).toHaveLength(4);
  });

  it('unique index on image_library.image_uri prevents duplicates', () => {
    db.insert(schema.imageLibrary).values({
      imageUri: 'file:///dup.jpg', dateAdded: 100,
    }).run();

    expect(() => {
      db.insert(schema.imageLibrary).values({
        imageUri: 'file:///dup.jpg', dateAdded: 200,
      }).run();
    }).toThrow();
  });
});

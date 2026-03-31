import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { count } from 'drizzle-orm';
import * as schema from './schema';
import { difficultyLevels } from './schema';

const expoDb = openDatabaseSync('puzzle_game.db');
expoDb.execSync('PRAGMA journal_mode = WAL;');
expoDb.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(expoDb, { schema });

export function initializeDatabase() {
  expoDb.execSync(`
    CREATE TABLE IF NOT EXISTS difficulty_levels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      grid_size INTEGER NOT NULL,
      label TEXT NOT NULL,
      piece_count INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS puzzle_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uri TEXT NOT NULL,
      name TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_id INTEGER NOT NULL REFERENCES puzzle_images(id),
      difficulty_id INTEGER NOT NULL REFERENCES difficulty_levels(id),
      name TEXT,
      time_limit_seconds INTEGER,
      status TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      completed_at INTEGER,
      elapsed_time_seconds INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS puzzle_pieces (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES games(id),
      correct_position INTEGER NOT NULL,
      current_position INTEGER,
      grid_x INTEGER NOT NULL,
      grid_y INTEGER NOT NULL,
      image_uri TEXT NOT NULL
    );
  `);

  seedDifficultyLevels();
}

function seedDifficultyLevels() {
  const existing = db.select({ value: count() }).from(difficultyLevels).get();
  if (existing && existing.value > 0) return;

  db.insert(difficultyLevels).values([
    { gridSize: 3, label: '3x3 (9 kawałków - łatwy)', pieceCount: 9 },
    { gridSize: 4, label: '4x4 (16 kawałków - średni)', pieceCount: 16 },
    { gridSize: 5, label: '5x5 (25 kawałków - trudny)', pieceCount: 25 },
    { gridSize: 6, label: '6x6 (36 kawałków - bardzo trudny)', pieceCount: 36 },
  ]).run();
}

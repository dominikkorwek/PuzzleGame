import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { count } from 'drizzle-orm';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as schema from './schema';
import { difficultyLevels, imageLibrary, puzzleImages } from './schema';

const preparedPhotosCtx = require.context(
  '../../assets/prepared_photos',
  false,
  /\.(png|jpe?g)$/i,
);

const expoDb = openDatabaseSync('puzzle_game.db');
expoDb.execSync('PRAGMA journal_mode = WAL;');
expoDb.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(expoDb, { schema });

function ensureGamesTimeLimitColumn() {
  try {
    expoDb.execSync('ALTER TABLE games ADD COLUMN time_limit_seconds INTEGER');
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!/duplicate column|already exists/i.test(msg)) {
      console.warn('ensureGamesTimeLimitColumn:', e);
    }
  }
}

export async function initializeDatabase() {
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
    CREATE TABLE IF NOT EXISTS image_library (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_uri TEXT NOT NULL UNIQUE,
      date_added INTEGER NOT NULL,
      is_bundled INTEGER NOT NULL DEFAULT 0
    );
  `);

  ensureGamesTimeLimitColumn();

  seedDifficultyLevels();
  await seedImageLibrary();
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

async function seedImageLibrary() {
  const existing = db.select({ value: count() }).from(imageLibrary).get();
  if (existing && existing.value > 0) return;

  const destDir = new Directory(Paths.document, 'prepared_photos');
  if (!destDir.exists) destDir.create();

  const keys = preparedPhotosCtx.keys();
  for (const key of keys) {
    const asset = Asset.fromModule(preparedPhotosCtx(key));
    await asset.downloadAsync();
    if (!asset.localUri) continue;

    const filename = key.replace('./', '');
    const destFile = new File(destDir, filename);
    if (!destFile.exists) {
      new File(asset.localUri).copy(destFile);
    }

    db.insert(imageLibrary)
      .values({ imageUri: destFile.uri, dateAdded: 0, isBundled: 1 })
      .onConflictDoNothing()
      .run();
  }

  const existingImages = db.select().from(puzzleImages).all();
  for (const img of existingImages) {
    db.insert(imageLibrary)
      .values({ imageUri: img.uri, dateAdded: img.createdAt })
      .onConflictDoNothing()
      .run();
  }
}

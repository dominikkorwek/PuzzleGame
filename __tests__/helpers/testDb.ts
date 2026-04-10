import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import * as schema from '../../src/db/schema';

const migrationsDir = path.resolve(__dirname, '../../src/db/migrations');

const sqlite = new Database(':memory:');
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });

export function createTables() {
  const journal = JSON.parse(
    fs.readFileSync(path.join(migrationsDir, 'meta', '_journal.json'), 'utf-8'),
  );

  const entries = [...journal.entries].sort(
    (a: { idx: number }, b: { idx: number }) => a.idx - b.idx,
  );

  for (const entry of entries) {
    const migrationSql = fs.readFileSync(
      path.join(migrationsDir, `${entry.tag}.sql`),
      'utf-8',
    );
    const statements = migrationSql
      .split('--> statement-breakpoint')
      .map((s: string) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      sqlite.exec(stmt);
    }
  }
}

export function clearAllTables() {
  sqlite.exec('DELETE FROM puzzle_pieces');
  sqlite.exec('DELETE FROM games');
  sqlite.exec('DELETE FROM puzzle_images');
  sqlite.exec('DELETE FROM image_library');
  sqlite.exec('DELETE FROM difficulty_levels');
}

export function closeSqlite() {
  sqlite.close();
}

export { sqlite };

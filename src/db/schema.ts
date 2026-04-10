import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const difficultyLevels = sqliteTable('difficulty_levels', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  gridSize: integer('grid_size').notNull(),
  label: text('label').notNull(),
  pieceCount: integer('piece_count').notNull(),
});

export const puzzleImages = sqliteTable('puzzle_images', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  libraryImageId: integer('library_image_id').references(() => imageLibrary.id).notNull(),
  uri: text('uri').notNull(),
  name: text('name'),
  createdAt: integer('created_at').notNull(),
});

export const games = sqliteTable('games', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  imageId: integer('image_id').references(() => puzzleImages.id).notNull(),
  difficultyId: integer('difficulty_id').references(() => difficultyLevels.id).notNull(),
  name: text('name'),
  timeLimitSeconds: integer('time_limit_seconds'),
  status: text('status').notNull(),
  startedAt: integer('started_at').notNull(),
  completedAt: integer('completed_at'),
  elapsedTimeSeconds: integer('elapsed_time_seconds').notNull().default(0),
});

export const puzzlePieces = sqliteTable('puzzle_pieces', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  gameId: integer('game_id').references(() => games.id).notNull(),
  correctPosition: integer('correct_position').notNull(),
  currentPosition: integer('current_position'),
  gridX: integer('grid_x').notNull(),
  gridY: integer('grid_y').notNull(),
  imageUri: text('image_uri').notNull(),
});

export const imageLibrary = sqliteTable('image_library', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  imageUri: text('image_uri').notNull().unique(),
  thumbnailUri: text('thumbnail_uri'),
  dateAdded: integer('date_added').notNull(),
  isBundled: integer('is_bundled').notNull().default(0),
});

export const difficultyLevelsRelations = relations(difficultyLevels, ({ many }) => ({
  games: many(games),
}));

export const puzzleImagesRelations = relations(puzzleImages, ({ one, many }) => ({
  libraryImage: one(imageLibrary, { fields: [puzzleImages.libraryImageId], references: [imageLibrary.id] }),
  games: many(games),
}));

export const imageLibraryRelations = relations(imageLibrary, ({ many }) => ({
  puzzleImages: many(puzzleImages),
}));

export const gamesRelations = relations(games, ({ one, many }) => ({
  image: one(puzzleImages, { fields: [games.imageId], references: [puzzleImages.id] }),
  difficulty: one(difficultyLevels, { fields: [games.difficultyId], references: [difficultyLevels.id] }),
  pieces: many(puzzlePieces),
}));

export const puzzlePiecesRelations = relations(puzzlePieces, ({ one }) => ({
  game: one(games, { fields: [puzzlePieces.gameId], references: [games.id] }),
}));

export type DifficultyLevel = typeof difficultyLevels.$inferSelect;
export type NewDifficultyLevel = typeof difficultyLevels.$inferInsert;
export type PuzzleImage = typeof puzzleImages.$inferSelect;
export type NewPuzzleImage = typeof puzzleImages.$inferInsert;
export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type PuzzlePiece = typeof puzzlePieces.$inferSelect;
export type NewPuzzlePiece = typeof puzzlePieces.$inferInsert;
export type ImageLibraryEntry = typeof imageLibrary.$inferSelect;
export type NewImageLibraryEntry = typeof imageLibrary.$inferInsert;

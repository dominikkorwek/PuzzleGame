CREATE TABLE `difficulty_levels` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`grid_size` integer NOT NULL,
	`label` text NOT NULL,
	`piece_count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `games` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`image_id` integer NOT NULL,
	`difficulty_id` integer NOT NULL,
	`name` text,
	`time_limit_seconds` integer,
	`status` text NOT NULL,
	`started_at` integer NOT NULL,
	`completed_at` integer,
	`elapsed_time_seconds` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`image_id`) REFERENCES `puzzle_images`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`difficulty_id`) REFERENCES `difficulty_levels`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `image_library` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`image_uri` text NOT NULL,
	`thumbnail_uri` text,
	`date_added` integer NOT NULL,
	`is_bundled` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `image_library_image_uri_unique` ON `image_library` (`image_uri`);--> statement-breakpoint
CREATE TABLE `puzzle_images` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`library_image_id` integer NOT NULL,
	`uri` text NOT NULL,
	`name` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`library_image_id`) REFERENCES `image_library`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `puzzle_pieces` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game_id` integer NOT NULL,
	`correct_position` integer NOT NULL,
	`current_position` integer,
	`grid_x` integer NOT NULL,
	`grid_y` integer NOT NULL,
	`image_uri` text NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE no action
);

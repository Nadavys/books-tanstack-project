CREATE TABLE `books` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`author` text NOT NULL,
	`year` integer NOT NULL,
	`genre` text NOT NULL,
	`description` text NOT NULL,
	`cover_url` text,
	`pages` integer,
	`status` text DEFAULT 'to-read' NOT NULL
);

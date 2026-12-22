CREATE TABLE `submissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`client` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `submissions_client_time` ON `submissions` (`client`,`created_at`);--> statement-breakpoint
CREATE INDEX `submissions_time` ON `submissions` (`created_at`);
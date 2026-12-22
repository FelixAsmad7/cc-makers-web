CREATE TABLE `enquiries` (
	`reference` text PRIMARY KEY NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`type` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`business` text,
	`product` text,
	`specifications` text,
	`artwork` text,
	`message` text
);

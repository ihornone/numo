ALTER TABLE `api_keys` ADD `user_id` text DEFAULT 'dev-owner' NOT NULL;--> statement-breakpoint
CREATE INDEX `api_keys_user_idx` ON `api_keys` (`user_id`);--> statement-breakpoint
ALTER TABLE `links` ADD `user_id` text DEFAULT 'dev-owner' NOT NULL;--> statement-breakpoint
CREATE INDEX `links_user_idx` ON `links` (`user_id`);--> statement-breakpoint
ALTER TABLE `websites` ADD `user_id` text DEFAULT 'dev-owner' NOT NULL;--> statement-breakpoint
CREATE INDEX `websites_user_idx` ON `websites` (`user_id`);
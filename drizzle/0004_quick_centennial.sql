ALTER TABLE `check_tasks` MODIFY COLUMN `sourceType` enum('sitemap','file','list','crawl') NOT NULL;--> statement-breakpoint
ALTER TABLE `check_tasks` MODIFY COLUMN `sourceConfig` json NOT NULL;
ALTER TABLE `check_results` ADD `markStatus` enum('fixed','ignored');--> statement-breakpoint
ALTER TABLE `check_results` ADD `markedAt` timestamp;--> statement-breakpoint
ALTER TABLE `check_results` ADD `markedBy` int;
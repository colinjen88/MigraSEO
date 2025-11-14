CREATE TABLE `check_results` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` int NOT NULL,
	`url` text NOT NULL,
	`finalUrl` text,
	`status` enum('pending','completed','error') NOT NULL DEFAULT 'pending',
	`passed` boolean NOT NULL DEFAULT true,
	`statusCode` int,
	`redirectChain` json,
	`robotsBlocked` boolean NOT NULL DEFAULT false,
	`redirectIssues` json,
	`canonicalIssues` json,
	`contentIssues` json,
	`seoIssues` json,
	`pageTitle` text,
	`metaDescription` text,
	`canonicalUrl` text,
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `check_results_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `check_tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`taskName` varchar(255) NOT NULL,
	`status` enum('pending','running','completed','failed') NOT NULL DEFAULT 'pending',
	`sourceType` enum('sitemap','file','list','crawl') NOT NULL,
	`sourceConfig` json NOT NULL,
	`enableRobotsCheck` boolean NOT NULL DEFAULT false,
	`enableRedirectCheck` boolean NOT NULL DEFAULT true,
	`enableCanonicalCheck` boolean NOT NULL DEFAULT true,
	`enableContentCheck` boolean NOT NULL DEFAULT false,
	`enableSeoCheck` boolean NOT NULL DEFAULT true,
	`checkConfig` json,
	`totalUrls` int NOT NULL DEFAULT 0,
	`completedUrls` int NOT NULL DEFAULT 0,
	`passedUrls` int NOT NULL DEFAULT 0,
	`failedUrls` int NOT NULL DEFAULT 0,
	`totalIssues` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`startedAt` timestamp,
	`completedAt` timestamp,
	CONSTRAINT `check_tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `issue_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` int NOT NULL,
	`issueCategory` varchar(50) NOT NULL,
	`issueType` varchar(100) NOT NULL,
	`count` int NOT NULL DEFAULT 1,
	`exampleUrls` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `issue_stats_id` PRIMARY KEY(`id`)
);

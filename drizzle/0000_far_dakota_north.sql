CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`month` text NOT NULL,
	`activity_date` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text DEFAULT '' NOT NULL,
	`location` text DEFAULT '' NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `activities_month_date_idx` ON `activities` (`month`,`activity_date`,`start_time`);--> statement-breakpoint
CREATE TABLE `month_settings` (
	`month` text PRIMARY KEY NOT NULL,
	`theme` text DEFAULT 'classic' NOT NULL,
	`station_name` text DEFAULT '家在唐镇' NOT NULL,
	`subtitle` text DEFAULT '乐唐党群服务站 · 给生活加点 TANG~' NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `poster_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`note` text DEFAULT '自定义模板' NOT NULL,
	`palette` text NOT NULL,
	`created_at` integer NOT NULL
);

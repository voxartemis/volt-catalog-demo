CREATE TABLE `leads` (
	`id` text PRIMARY KEY NOT NULL,
	`session` text NOT NULL,
	`request_key` text NOT NULL,
	`product` text NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`contact` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leads_request` ON `leads` (`session`,`request_key`);--> statement-breakpoint
CREATE INDEX `leads_session_time` ON `leads` (`session`,`created_at`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`session` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `notification_lead` ON `notifications` (`lead_id`);--> statement-breakpoint
CREATE INDEX `notifications_session` ON `notifications` (`session`);
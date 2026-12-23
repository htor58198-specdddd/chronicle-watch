CREATE TABLE IF NOT EXISTS `tier_rankings` (
	`user_id` text NOT NULL,
	`content_id` text NOT NULL,
	`tier` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	PRIMARY KEY(`user_id`, `content_id`),
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "tier_rankings_valid_tier" CHECK("tier_rankings"."tier" IN ('S', 'A', 'B', 'C', 'D'))
);

CREATE TABLE `visitors` (
  `id` varchar(36) NOT NULL,
  `website_id` varchar(36) NOT NULL,
  `visitor_token_hash` varchar(64) NOT NULL,
  `display_name` varchar(160),
  `email` varchar(320),
  `first_seen_at` datetime NOT NULL,
  `last_seen_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  CONSTRAINT `visitors_id` PRIMARY KEY(`id`),
  CONSTRAINT `visitors_token_hash_unique` UNIQUE(`visitor_token_hash`),
  CONSTRAINT `visitors_website_id_websites_id_fk` FOREIGN KEY (`website_id`) REFERENCES `websites`(`id`) ON DELETE cascade
);
CREATE INDEX `visitors_website_id_idx` ON `visitors` (`website_id`);
CREATE INDEX `visitors_email_idx` ON `visitors` (`email`);

CREATE TABLE `conversations` (
  `id` varchar(36) NOT NULL,
  `website_id` varchar(36) NOT NULL,
  `visitor_id` varchar(36) NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'open',
  `assigned_to_user_id` varchar(36),
  `subject` varchar(180),
  `last_message_at` datetime NOT NULL,
  `resolved_at` datetime,
  `archived_at` datetime,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  CONSTRAINT `conversations_id` PRIMARY KEY(`id`),
  CONSTRAINT `conversations_website_id_websites_id_fk` FOREIGN KEY (`website_id`) REFERENCES `websites`(`id`) ON DELETE cascade,
  CONSTRAINT `conversations_visitor_id_visitors_id_fk` FOREIGN KEY (`visitor_id`) REFERENCES `visitors`(`id`) ON DELETE cascade,
  CONSTRAINT `conversations_assigned_to_user_id_users_id_fk` FOREIGN KEY (`assigned_to_user_id`) REFERENCES `users`(`id`) ON DELETE set null
);
CREATE INDEX `conversations_website_status_idx` ON `conversations` (`website_id`, `status`, `last_message_at`);
CREATE INDEX `conversations_visitor_id_idx` ON `conversations` (`visitor_id`);
CREATE INDEX `conversations_assigned_user_idx` ON `conversations` (`assigned_to_user_id`);

CREATE TABLE `messages` (
  `id` varchar(36) NOT NULL,
  `conversation_id` varchar(36) NOT NULL,
  `sender_type` varchar(24) NOT NULL,
  `sender_user_id` varchar(36),
  `body` text NOT NULL,
  `created_at` datetime NOT NULL,
  CONSTRAINT `messages_id` PRIMARY KEY(`id`),
  CONSTRAINT `messages_conversation_id_conversations_id_fk` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE cascade,
  CONSTRAINT `messages_sender_user_id_users_id_fk` FOREIGN KEY (`sender_user_id`) REFERENCES `users`(`id`) ON DELETE set null
);
CREATE INDEX `messages_conversation_created_idx` ON `messages` (`conversation_id`, `created_at`);

CREATE TABLE `conversation_internal_notes` (
  `id` varchar(36) NOT NULL,
  `conversation_id` varchar(36) NOT NULL,
  `author_user_id` varchar(36) NOT NULL,
  `body` text NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  CONSTRAINT `conversation_internal_notes_id` PRIMARY KEY(`id`),
  CONSTRAINT `conversation_notes_conversation_id_conversations_id_fk` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE cascade,
  CONSTRAINT `conversation_notes_author_user_id_users_id_fk` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE cascade
);
CREATE INDEX `conversation_notes_conversation_created_idx` ON `conversation_internal_notes` (`conversation_id`, `created_at`);

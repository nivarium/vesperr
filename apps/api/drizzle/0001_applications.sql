CREATE TABLE `applications` (
  `id` varchar(36) NOT NULL,
  `applicant_name` varchar(160) NOT NULL,
  `email` varchar(320) NOT NULL,
  `desired_plan` varchar(24) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'submitted',
  `business_name` varchar(180),
  `message` varchar(2000),
  `reviewed_at` datetime,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `applications_email_idx` (`email`),
  KEY `applications_status_idx` (`status`),
  KEY `applications_created_at_idx` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `application_website_submissions` (
  `id` varchar(36) NOT NULL,
  `application_id` varchar(36) NOT NULL,
  `website_url` varchar(2048) NOT NULL,
  `normalized_host` varchar(253) NOT NULL,
  `review_status` varchar(32) NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `application_websites_application_id_idx` (`application_id`),
  CONSTRAINT `application_websites_application_fk` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `application_reviews` (
  `id` varchar(36) NOT NULL,
  `application_id` varchar(36) NOT NULL,
  `reviewer_user_id` varchar(36) NOT NULL,
  `decision` varchar(32) NOT NULL,
  `internal_note` varchar(4000),
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `application_reviews_application_id_idx` (`application_id`),
  CONSTRAINT `application_reviews_application_fk` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE,
  CONSTRAINT `application_reviews_reviewer_fk` FOREIGN KEY (`reviewer_user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `application_creation_links` (
  `id` varchar(36) NOT NULL,
  `application_id` varchar(36) NOT NULL,
  `token_hash` varchar(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `consumed_at` datetime,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `application_creation_links_token_unique` (`token_hash`),
  KEY `application_creation_links_application_id_idx` (`application_id`),
  CONSTRAINT `application_creation_links_application_fk` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

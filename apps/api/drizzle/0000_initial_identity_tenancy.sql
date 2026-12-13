CREATE TABLE `users` (
  `id` varchar(36) NOT NULL,
  `email` varchar(320) NOT NULL,
  `display_name` varchar(160),
  `email_verified_at` datetime,
  `is_active` boolean NOT NULL DEFAULT true,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  CONSTRAINT `users_pk` PRIMARY KEY (`id`),
  CONSTRAINT `users_email_unique` UNIQUE (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `user_credentials` (
  `user_id` varchar(36) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `password_changed_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  CONSTRAINT `user_credentials_pk` PRIMARY KEY (`user_id`),
  CONSTRAINT `user_credentials_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sessions` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `session_type` varchar(24) NOT NULL,
  `token_hash` varchar(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `last_seen_at` datetime,
  `revoked_at` datetime,
  `created_at` datetime NOT NULL,
  CONSTRAINT `sessions_pk` PRIMARY KEY (`id`),
  CONSTRAINT `sessions_token_hash_unique` UNIQUE (`token_hash`),
  KEY `sessions_user_id_idx` (`user_id`),
  KEY `sessions_expires_at_idx` (`expires_at`),
  CONSTRAINT `sessions_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `businesses` (
  `id` varchar(36) NOT NULL,
  `name` varchar(180) NOT NULL,
  `slug` varchar(120) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  CONSTRAINT `businesses_pk` PRIMARY KEY (`id`),
  CONSTRAINT `businesses_slug_unique` UNIQUE (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `business_memberships` (
  `id` varchar(36) NOT NULL,
  `business_id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `role` varchar(32) NOT NULL,
  `is_active` boolean NOT NULL DEFAULT true,
  `created_at` datetime NOT NULL,
  CONSTRAINT `business_memberships_pk` PRIMARY KEY (`id`),
  KEY `business_memberships_user_id_idx` (`user_id`),
  KEY `business_memberships_business_id_idx` (`business_id`),
  CONSTRAINT `business_memberships_business_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `business_memberships_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

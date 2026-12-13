CREATE TABLE `admin_roles` (
  `id` varchar(36) NOT NULL,
  `key` varchar(64) NOT NULL,
  `name` varchar(120) NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `admin_roles_key_unique` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `admin_user_roles` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `role_id` varchar(36) NOT NULL,
  `granted_by` varchar(36),
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `admin_user_roles_user_role_unique` (`user_id`, `role_id`),
  KEY `admin_user_roles_user_id_idx` (`user_id`),
  CONSTRAINT `admin_user_roles_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `admin_user_roles_role_fk` FOREIGN KEY (`role_id`) REFERENCES `admin_roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `admin_user_roles_granted_by_fk` FOREIGN KEY (`granted_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `admin_actions` (
  `id` varchar(36) NOT NULL,
  `actor_user_id` varchar(36) NOT NULL,
  `action` varchar(100) NOT NULL,
  `target_type` varchar(64) NOT NULL,
  `target_id` varchar(36) NOT NULL,
  `metadata` varchar(4000),
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `admin_actions_actor_idx` (`actor_user_id`),
  KEY `admin_actions_target_idx` (`target_type`, `target_id`),
  CONSTRAINT `admin_actions_actor_fk` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `admin_roles` (`id`, `key`, `name`, `created_at`) VALUES
('00000000-0000-4000-8000-000000000001', 'super_admin', 'Super Administrator', UTC_TIMESTAMP()),
('00000000-0000-4000-8000-000000000002', 'admin', 'Administrator', UTC_TIMESTAMP()),
('00000000-0000-4000-8000-000000000003', 'reviewer', 'Application Reviewer', UTC_TIMESTAMP());

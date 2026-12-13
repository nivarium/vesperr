CREATE TABLE `websites` (
  `id` varchar(36) NOT NULL,
  `business_id` varchar(36) NOT NULL,
  `name` varchar(180) NOT NULL,
  `primary_url` varchar(2048) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'pending_review',
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `websites_business_id_idx` (`business_id`),
  CONSTRAINT `websites_business_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `website_domains` (
  `id` varchar(36) NOT NULL,
  `website_id` varchar(36) NOT NULL,
  `hostname` varchar(253) NOT NULL,
  `is_primary` boolean NOT NULL DEFAULT FALSE,
  `verification_status` varchar(32) NOT NULL DEFAULT 'unverified',
  `verification_token_hash` varchar(64),
  `verified_at` datetime,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `website_domains_hostname_unique` (`hostname`),
  KEY `website_domains_website_id_idx` (`website_id`),
  CONSTRAINT `website_domains_website_fk` FOREIGN KEY (`website_id`) REFERENCES `websites` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

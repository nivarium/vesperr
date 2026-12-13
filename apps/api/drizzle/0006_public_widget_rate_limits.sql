CREATE TABLE `public_widget_rate_limits` (
  `id` varchar(64) NOT NULL,
  `hits` int unsigned NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  CONSTRAINT `public_widget_rate_limits_id` PRIMARY KEY(`id`)
);
CREATE INDEX `public_widget_rate_limits_expires_at_idx` ON `public_widget_rate_limits` (`expires_at`);

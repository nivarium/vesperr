CREATE TABLE `widget_configs` (
  `id` varchar(36) NOT NULL,
  `website_id` varchar(36) NOT NULL,
  `is_enabled` boolean NOT NULL DEFAULT true,
  `primary_color` varchar(7) NOT NULL DEFAULT '#111111',
  `position` varchar(16) NOT NULL DEFAULT 'right',
  `launcher_text` varchar(48) NOT NULL DEFAULT 'Mesaj gönder',
  `welcome_message` varchar(500) NOT NULL DEFAULT 'Merhaba! Size nasıl yardımcı olabiliriz?',
  `offline_message` varchar(500) NOT NULL DEFAULT 'Mesajınızı bırakın, size en kısa sürede dönüş yapalım.',
  `show_branding` boolean NOT NULL DEFAULT true,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  CONSTRAINT `widget_configs_id` PRIMARY KEY(`id`),
  CONSTRAINT `widget_configs_website_id_unique` UNIQUE(`website_id`),
  CONSTRAINT `widget_configs_website_id_websites_id_fk` FOREIGN KEY (`website_id`) REFERENCES `websites`(`id`) ON DELETE cascade
);

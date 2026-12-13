import {
  boolean,
  datetime,
  index,
  int,
  mysqlTable,
  text,
  uniqueIndex,
  varchar
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  displayName: varchar("display_name", { length: 160 }),
  emailVerifiedAt: datetime("email_verified_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  emailUnique: uniqueIndex("users_email_unique").on(table.email)
}));

export const userCredentials = mysqlTable("user_credentials", {
  userId: varchar("user_id", { length: 36 }).primaryKey().references(() => users.id, { onDelete: "cascade" }),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  passwordChangedAt: datetime("password_changed_at").notNull(),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
});

export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionType: varchar("session_type", { length: 24 }).notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull(),
  expiresAt: datetime("expires_at").notNull(),
  lastSeenAt: datetime("last_seen_at"),
  revokedAt: datetime("revoked_at"),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  tokenUnique: uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
  userIndex: index("sessions_user_id_idx").on(table.userId),
  expiryIndex: index("sessions_expires_at_idx").on(table.expiresAt)
}));

export const businesses = mysqlTable("businesses", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  slugUnique: uniqueIndex("businesses_slug_unique").on(table.slug)
}));

export const businessMemberships = mysqlTable("business_memberships", {
  id: varchar("id", { length: 36 }).primaryKey(),
  businessId: varchar("business_id", { length: 36 }).notNull().references(() => businesses.id, { onDelete: "cascade" }),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 32 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  userIndex: index("business_memberships_user_id_idx").on(table.userId),
  businessIndex: index("business_memberships_business_id_idx").on(table.businessId)
}));


export const applications = mysqlTable("applications", {
  id: varchar("id", { length: 36 }).primaryKey(),
  applicantName: varchar("applicant_name", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  desiredPlan: varchar("desired_plan", { length: 24 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("submitted"),
  businessName: varchar("business_name", { length: 180 }),
  message: varchar("message", { length: 2000 }),
  reviewedAt: datetime("reviewed_at"),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  emailIndex: index("applications_email_idx").on(table.email),
  statusIndex: index("applications_status_idx").on(table.status),
  createdIndex: index("applications_created_at_idx").on(table.createdAt)
}));

export const applicationWebsiteSubmissions = mysqlTable("application_website_submissions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  applicationId: varchar("application_id", { length: 36 }).notNull().references(() => applications.id, { onDelete: "cascade" }),
  websiteUrl: varchar("website_url", { length: 2048 }).notNull(),
  normalizedHost: varchar("normalized_host", { length: 253 }).notNull(),
  reviewStatus: varchar("review_status", { length: 32 }).notNull().default("pending"),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  applicationIndex: index("application_websites_application_id_idx").on(table.applicationId)
}));

export const applicationReviews = mysqlTable("application_reviews", {
  id: varchar("id", { length: 36 }).primaryKey(),
  applicationId: varchar("application_id", { length: 36 }).notNull().references(() => applications.id, { onDelete: "cascade" }),
  reviewerUserId: varchar("reviewer_user_id", { length: 36 }).notNull().references(() => users.id),
  decision: varchar("decision", { length: 32 }).notNull(),
  internalNote: varchar("internal_note", { length: 4000 }),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  applicationIndex: index("application_reviews_application_id_idx").on(table.applicationId)
}));

export const applicationCreationLinks = mysqlTable("application_creation_links", {
  id: varchar("id", { length: 36 }).primaryKey(),
  applicationId: varchar("application_id", { length: 36 }).notNull().references(() => applications.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 64 }).notNull(),
  expiresAt: datetime("expires_at").notNull(),
  consumedAt: datetime("consumed_at"),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  tokenUnique: uniqueIndex("application_creation_links_token_unique").on(table.tokenHash),
  applicationIndex: index("application_creation_links_application_id_idx").on(table.applicationId)
}));


export const adminRoles = mysqlTable("admin_roles", {
  id: varchar("id", { length: 36 }).primaryKey(),
  key: varchar("key", { length: 64 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  keyUnique: uniqueIndex("admin_roles_key_unique").on(table.key)
}));

export const adminUserRoles = mysqlTable("admin_user_roles", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  roleId: varchar("role_id", { length: 36 }).notNull().references(() => adminRoles.id, { onDelete: "cascade" }),
  grantedBy: varchar("granted_by", { length: 36 }).references(() => users.id),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  userRoleUnique: uniqueIndex("admin_user_roles_user_role_unique").on(table.userId, table.roleId),
  userIndex: index("admin_user_roles_user_id_idx").on(table.userId)
}));

export const adminActions = mysqlTable("admin_actions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  actorUserId: varchar("actor_user_id", { length: 36 }).notNull().references(() => users.id),
  action: varchar("action", { length: 100 }).notNull(),
  targetType: varchar("target_type", { length: 64 }).notNull(),
  targetId: varchar("target_id", { length: 36 }).notNull(),
  metadata: varchar("metadata", { length: 4000 }),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  actorIndex: index("admin_actions_actor_idx").on(table.actorUserId),
  targetIndex: index("admin_actions_target_idx").on(table.targetType, table.targetId)
}));


export const websites = mysqlTable("websites", {
  id: varchar("id", { length: 36 }).primaryKey(),
  businessId: varchar("business_id", { length: 36 }).notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 180 }).notNull(),
  primaryUrl: varchar("primary_url", { length: 2048 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("pending_review"),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  businessIndex: index("websites_business_id_idx").on(table.businessId)
}));

export const websiteDomains = mysqlTable("website_domains", {
  id: varchar("id", { length: 36 }).primaryKey(),
  websiteId: varchar("website_id", { length: 36 }).notNull().references(() => websites.id, { onDelete: "cascade" }),
  hostname: varchar("hostname", { length: 253 }).notNull(),
  isPrimary: boolean("is_primary").notNull().default(false),
  verificationStatus: varchar("verification_status", { length: 32 }).notNull().default("unverified"),
  verificationTokenHash: varchar("verification_token_hash", { length: 64 }),
  verifiedAt: datetime("verified_at"),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  hostnameIndex: index("website_domains_hostname_idx").on(table.hostname),
  websiteIndex: index("website_domains_website_id_idx").on(table.websiteId)
}));


export const widgetConfigs = mysqlTable("widget_configs", {
  id: varchar("id", { length: 36 }).primaryKey(),
  websiteId: varchar("website_id", { length: 36 }).notNull().references(() => websites.id, { onDelete: "cascade" }),
  isEnabled: boolean("is_enabled").notNull().default(true),
  primaryColor: varchar("primary_color", { length: 7 }).notNull().default("#111111"),
  position: varchar("position", { length: 16 }).notNull().default("right"),
  launcherText: varchar("launcher_text", { length: 48 }).notNull().default("Mesaj gönder"),
  welcomeMessage: varchar("welcome_message", { length: 500 }).notNull().default("Merhaba! Size nasıl yardımcı olabiliriz?"),
  offlineMessage: varchar("offline_message", { length: 500 }).notNull().default("Mesajınızı bırakın, size en kısa sürede dönüş yapalım."),
  showBranding: boolean("show_branding").notNull().default(true),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  websiteUnique: uniqueIndex("widget_configs_website_id_unique").on(table.websiteId)
}));


export const visitors = mysqlTable("visitors", {
  id: varchar("id", { length: 36 }).primaryKey(),
  websiteId: varchar("website_id", { length: 36 }).notNull().references(() => websites.id, { onDelete: "cascade" }),
  visitorTokenHash: varchar("visitor_token_hash", { length: 64 }).notNull(),
  displayName: varchar("display_name", { length: 160 }),
  email: varchar("email", { length: 320 }),
  firstSeenAt: datetime("first_seen_at").notNull(),
  lastSeenAt: datetime("last_seen_at").notNull(),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  tokenUnique: uniqueIndex("visitors_token_hash_unique").on(table.visitorTokenHash),
  websiteIndex: index("visitors_website_id_idx").on(table.websiteId),
  emailIndex: index("visitors_email_idx").on(table.email)
}));

export const conversations = mysqlTable("conversations", {
  id: varchar("id", { length: 36 }).primaryKey(),
  websiteId: varchar("website_id", { length: 36 }).notNull().references(() => websites.id, { onDelete: "cascade" }),
  visitorId: varchar("visitor_id", { length: 36 }).notNull().references(() => visitors.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 24 }).notNull().default("open"),
  assignedToUserId: varchar("assigned_to_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
  subject: varchar("subject", { length: 180 }),
  lastMessageAt: datetime("last_message_at").notNull(),
  resolvedAt: datetime("resolved_at"),
  archivedAt: datetime("archived_at"),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  websiteStatusIndex: index("conversations_website_status_idx").on(table.websiteId, table.status, table.lastMessageAt),
  visitorIndex: index("conversations_visitor_id_idx").on(table.visitorId),
  assigneeIndex: index("conversations_assigned_user_idx").on(table.assignedToUserId)
}));

export const messages = mysqlTable("messages", {
  id: varchar("id", { length: 36 }).primaryKey(),
  conversationId: varchar("conversation_id", { length: 36 }).notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderType: varchar("sender_type", { length: 24 }).notNull(),
  senderUserId: varchar("sender_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  conversationCreatedIndex: index("messages_conversation_created_idx").on(table.conversationId, table.createdAt)
}));

export const conversationInternalNotes = mysqlTable("conversation_internal_notes", {
  id: varchar("id", { length: 36 }).primaryKey(),
  conversationId: varchar("conversation_id", { length: 36 }).notNull().references(() => conversations.id, { onDelete: "cascade" }),
  authorUserId: varchar("author_user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: datetime("created_at").notNull(),
  updatedAt: datetime("updated_at").notNull()
}, (table) => ({
  conversationCreatedIndex: index("conversation_notes_conversation_created_idx").on(table.conversationId, table.createdAt)
}));


export const publicWidgetRateLimits = mysqlTable("public_widget_rate_limits", {
  id: varchar("id", { length: 64 }).primaryKey(),
  hits: int("hits", { unsigned: true }).notNull(),
  expiresAt: datetime("expires_at").notNull(),
  createdAt: datetime("created_at").notNull()
}, (table) => ({
  expiryIndex: index("public_widget_rate_limits_expires_at_idx").on(table.expiresAt)
}));

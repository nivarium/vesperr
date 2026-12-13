import {
  boolean,
  datetime,
  index,
  mysqlTable,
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

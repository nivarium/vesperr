import { randomUUID } from "node:crypto";
import { createPool } from "mysql2/promise";
import * as argon2 from "argon2";

async function main() {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  const databaseUrl = process.env.DATABASE_URL;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set ADMIN_BOOTSTRAP_EMAIL to a valid email address.");
  }
  if (!password || password.length < 16 || password.length > 128) {
    throw new Error("Set ADMIN_BOOTSTRAP_PASSWORD to a unique password of 16–128 characters.");
  }
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");

  const url = new URL(databaseUrl);
  const pool = createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    connectionLimit: 1,
    timezone: "Z"
  });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    if ((existing as Array<{ id: string }>).length) {
      throw new Error("A user with this email already exists; bootstrap will not modify existing accounts.");
    }
    const [roles] = await connection.execute(
      "SELECT id FROM admin_roles WHERE `key` = 'super_admin' LIMIT 1"
    );
    const role = (roles as Array<{ id: string }>)[0];
    if (!role) throw new Error("Admin roles are missing. Apply database migrations first.");

    const userId = randomUUID();
    const now = new Date();
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await connection.execute(
      "INSERT INTO users (id, email, display_name, email_verified_at, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, TRUE, ?, ?)",
      [userId, email, "VESPER Administrator", now, now, now]
    );
    await connection.execute(
      "INSERT INTO user_credentials (user_id, password_hash, password_changed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      [userId, passwordHash, now, now, now]
    );
    await connection.execute(
      "INSERT INTO admin_user_roles (id, user_id, role_id, granted_by, created_at) VALUES (?, ?, ?, NULL, ?)",
      [randomUUID(), userId, role.id, now]
    );
    await connection.commit();
    process.stdout.write(`Created initial super-admin account: ${email}\n`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Bootstrap failed"}\n`);
  process.exitCode = 1;
});

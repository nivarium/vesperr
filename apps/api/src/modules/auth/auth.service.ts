import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import { eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { adminRoles, adminUserRoles, sessions, userCredentials, users } from "../../database/schema";

@Injectable()
export class AuthService {
  constructor(private readonly database: DatabaseService, private readonly config: ConfigService) {}

  async login(emailInput: string, password: string) {
    const email = emailInput.trim().toLowerCase();
    const rows = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        isActive: users.isActive,
        passwordHash: userCredentials.passwordHash
      })
      .from(users)
      .innerJoin(userCredentials, eq(users.id, userCredentials.userId))
      .where(eq(users.email, email))
      .limit(1);

    const account = rows[0];
    if (!account || !account.isActive || !(await argon2.verify(account.passwordHash, password))) {
      throw new UnauthorizedException({
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." }
      });
    }

    const token = randomBytes(32).toString("base64url");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    await this.database.db.insert(sessions).values({
      id: randomUUID(),
      userId: account.id,
      sessionType: "business",
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt,
      createdAt: now
    });

    const cookieName = this.config.get<string>("SESSION_COOKIE_NAME") ?? "vesper_session";
    const secure = this.config.get<string>("NODE_ENV") === "production" ? "; Secure" : "";
    return {
      cookie: `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`,
      user: { id: account.id, email: account.email, displayName: account.displayName }
    };
  }

  async adminLogin(emailInput: string, password: string) {
    const email = emailInput.trim().toLowerCase();
    const rows = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        isActive: users.isActive,
        passwordHash: userCredentials.passwordHash,
        role: adminRoles.key
      })
      .from(users)
      .innerJoin(userCredentials, eq(users.id, userCredentials.userId))
      .innerJoin(adminUserRoles, eq(adminUserRoles.userId, users.id))
      .innerJoin(adminRoles, eq(adminUserRoles.roleId, adminRoles.id))
      .where(eq(users.email, email))
      .limit(1);

    const account = rows[0];
    if (!account || !account.isActive ||
      !["super_admin", "admin", "reviewer"].includes(account.role) ||
      !(await argon2.verify(account.passwordHash, password))) {
      throw new UnauthorizedException({
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." }
      });
    }

    const token = randomBytes(32).toString("base64url");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 8 * 60 * 60 * 1000);
    await this.database.db.insert(sessions).values({
      id: randomUUID(),
      userId: account.id,
      sessionType: "admin",
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt,
      createdAt: now
    });
    const cookieName = this.config.get<string>("ADMIN_SESSION_COOKIE_NAME") ?? "vesper_admin_session";
    const secure = this.config.get<string>("NODE_ENV") === "production" ? "; Secure" : "";
    return {
      cookie: `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${secure}`,
      user: { id: account.id, email: account.email, displayName: account.displayName, role: account.role }
    };
  }

  async logout(token?: string): Promise<void> {
    if (!token) return;
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await this.database.db.update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.tokenHash, tokenHash));
  }

  async validateSession(token: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const rows = await this.database.db
      .select({
        sessionId: sessions.id,
        userId: users.id,
        email: users.email,
        displayName: users.displayName,
        sessionType: sessions.sessionType,
        expiresAt: sessions.expiresAt,
        revokedAt: sessions.revokedAt,
        isActive: users.isActive
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(eq(sessions.tokenHash, tokenHash))
      .limit(1);

    const session = rows[0];
    if (!session || !session.isActive || session.revokedAt || session.expiresAt <= new Date()) {
      throw new UnauthorizedException();
    }
    return session;
  }
}

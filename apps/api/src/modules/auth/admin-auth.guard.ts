import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { and, eq } from "drizzle-orm";
import { createHash } from "node:crypto";
import { FastifyRequest } from "fastify";
import { DatabaseService } from "../../database/database.service";
import { adminRoles, adminUserRoles, sessions, users } from "../../database/schema";

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly database: DatabaseService, private readonly config: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequest & { admin?: { id: string; email: string; role: string } }>();
    const cookieName = this.config.get<string>("ADMIN_SESSION_COOKIE_NAME") ?? "vesper_admin_session";
    const prefix = `${cookieName}=`;
    const token = (request.headers.cookie ?? "").split(";").map((part) => part.trim())
      .find((part) => part.startsWith(prefix))?.slice(prefix.length);
    if (!token) throw new UnauthorizedException();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const rows = await this.database.db.select({
      userId: users.id, email: users.email, sessionType: sessions.sessionType,
      expiresAt: sessions.expiresAt, revokedAt: sessions.revokedAt,
      role: adminRoles.key, isActive: users.isActive
    }).from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .innerJoin(adminUserRoles, eq(adminUserRoles.userId, users.id))
      .innerJoin(adminRoles, eq(adminUserRoles.roleId, adminRoles.id))
      .where(eq(sessions.tokenHash, tokenHash)).limit(1);
    const session = rows[0];
    if (!session || !session.isActive || session.sessionType !== "admin" || session.revokedAt || session.expiresAt <= new Date()) {
      throw new UnauthorizedException();
    }
    if (!["super_admin", "admin", "reviewer"].includes(session.role)) throw new ForbiddenException();
    request.admin = { id: session.userId, email: session.email, role: session.role };
    return true;
  }
}

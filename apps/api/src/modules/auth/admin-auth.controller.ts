import { Body, Controller, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { FastifyReply, FastifyRequest } from "fastify";
import { AuthService } from "./auth.service";

type AdminLoginBody = { email?: unknown; password?: unknown };

@Controller("admin/auth")
export class AdminAuthController {
  constructor(private readonly auth: AuthService, private readonly config: ConfigService) {}

  @Post("login")
  async login(@Body() body: AdminLoginBody, @Res({ passthrough: true }) reply: FastifyReply) {
    if (typeof body?.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) ||
      typeof body.password !== "string" || body.password.length < 1 || body.password.length > 1024) {
      throw new UnauthorizedException({
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." }
      });
    }
    const result = await this.auth.adminLogin(body.email, body.password);
    reply.header("Set-Cookie", result.cookie);
    return { data: { user: result.user } };
  }

  @Post("logout")
  async logout(@Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const cookieName = this.config.get<string>("ADMIN_SESSION_COOKIE_NAME") ?? "vesper_admin_session";
    const prefix = `${cookieName}=`;
    const token = (request.headers.cookie ?? "").split(";").map((part) => part.trim())
      .find((part) => part.startsWith(prefix))?.slice(prefix.length);
    await this.auth.logout(token);
    const secure = this.config.get<string>("NODE_ENV") === "production" ? "; Secure" : "";
    reply.header("Set-Cookie", `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`);
    return { data: { success: true } };
  }
}

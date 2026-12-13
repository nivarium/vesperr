import { Body, Controller, Get, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { FastifyReply, FastifyRequest } from "fastify";
import { AuthService } from "./auth.service";

type LoginBody = { email?: unknown; password?: unknown };

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly config: ConfigService) {}

  @Post("login")
  async login(@Body() body: LoginBody, @Res({ passthrough: true }) reply: FastifyReply) {
    if (
      typeof body?.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) ||
      typeof body.password !== "string" ||
      body.password.length < 1 ||
      body.password.length > 1024
    ) {
      throw new UnauthorizedException({
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." }
      });
    }
    const result = await this.auth.login(body.email, body.password);
    reply.header("Set-Cookie", result.cookie);
    return { data: { user: result.user } };
  }

  @Post("logout")
  async logout(@Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const cookieName = this.config.get<string>("SESSION_COOKIE_NAME") ?? "vesper_session";
    const token = this.readCookie(request, cookieName);
    await this.auth.logout(token);
    const secure = this.config.get<string>("NODE_ENV") === "production" ? "; Secure" : "";
    reply.header("Set-Cookie", `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
    return { data: { success: true } };
  }

  @Get("session")
  async session(@Req() request: FastifyRequest) {
    const cookieName = this.config.get<string>("SESSION_COOKIE_NAME") ?? "vesper_session";
    const token = this.readCookie(request, cookieName);
    if (!token) throw new UnauthorizedException();
    const session = await this.auth.validateSession(token);
    return { data: { user: { id: session.userId, email: session.email, displayName: session.displayName } } };
  }

  private readCookie(request: FastifyRequest, name: string): string | undefined {
    const prefix = `${name}=`;
    return (request.headers.cookie ?? "")
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix))
      ?.slice(prefix.length);
  }
}

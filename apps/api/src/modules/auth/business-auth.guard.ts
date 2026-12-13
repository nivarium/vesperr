import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { FastifyRequest } from "fastify";
import { AuthService } from "./auth.service";

@Injectable()
export class BusinessAuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequest & { user?: {
      id: string;
      email: string;
      displayName: string | null;
      sessionType: string;
    } }>();
    const cookieName = this.config.get<string>("SESSION_COOKIE_NAME") ?? "vesper_session";
    const prefix = `${cookieName}=`;
    const token = (request.headers.cookie ?? "")
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix))
      ?.slice(prefix.length);

    if (!token) throw new UnauthorizedException();
    const session = await this.auth.validateSession(token);
    if (session.sessionType !== "business") throw new UnauthorizedException();
    request.user = {
      id: session.userId,
      email: session.email,
      displayName: session.displayName,
      sessionType: session.sessionType
    };
    return true;
  }
}

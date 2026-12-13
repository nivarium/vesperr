import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { FastifyRequest } from "fastify";

export type AdminIdentity = { id: string; email: string; role: string };

export const CurrentAdmin = createParamDecorator((_data: unknown, context: ExecutionContext): AdminIdentity | undefined => {
  const request = context.switchToHttp().getRequest<FastifyRequest & { admin?: AdminIdentity }>();
  return request.admin;
});

import { BadRequestException, Body, Controller, Get, Headers, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { BusinessAuthGuard } from "../auth/business-auth.guard";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { ConversationsService } from "./conversations.service";
import type { FastifyRequest } from "fastify";

@Controller("conversations")
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}



  @Get("public/widget/:websiteId/conversations/:conversationId/messages")
  async publicMessages(
    @Param("websiteId") websiteId: string,
    @Param("conversationId") conversationId: string,
    @Headers("origin") origin: string | undefined,
    @Headers("x-vesper-visitor-token") visitorToken: string | undefined,
    @Req() request: FastifyRequest
  ) {
    return { data: { messages: await this.conversations.getPublicMessages(
      websiteId, conversationId, origin, visitorToken ?? "", request.ip
    ) } };
  }

  @Post("public/widget/:websiteId/conversations")
  async createPublicConversation(
    @Param("websiteId") websiteId: string,
    @Headers("origin") origin: string | undefined,
    @Body() body: { visitorToken?: string; displayName?: string; email?: string; message?: string },
    @Req() request: FastifyRequest
  ) {
    return { data: await this.conversations.createPublicConversation(websiteId, origin, request.ip, body ?? {}) };
  }

  @Post("public/widget/:websiteId/conversations/:conversationId/messages")
  async visitorReply(
    @Param("websiteId") websiteId: string,
    @Param("conversationId") conversationId: string,
    @Headers("origin") origin: string | undefined,
    @Body() body: { visitorToken?: string; body?: string },
    @Req() request: FastifyRequest
  ) {
    return { data: await this.conversations.replyFromVisitor(
      websiteId, conversationId, origin, body?.visitorToken ?? "", body?.body ?? "", request.ip
    ) };
  }

  @Get()
  @UseGuards(BusinessAuthGuard)
  async list(@CurrentUser() user: AuthenticatedUser, @Query("status") status?: string) {
    return { data: { conversations: await this.conversations.listForUser(user.id, status) } };
  }

  @Get(":id")
  @UseGuards(BusinessAuthGuard)
  async detail(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return { data: await this.conversations.getForUser(user.id, id) };
  }

  @Post(":id/messages")
  @UseGuards(BusinessAuthGuard)
  async sendMessage(
    @Param("id") id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { body?: string }
  ) {
    return { data: { message: await this.conversations.sendAgentMessage(user.id, id, body?.body ?? "") } };
  }

  @Post(":id/notes")
  @UseGuards(BusinessAuthGuard)
  async addNote(
    @Param("id") id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { body?: string }
  ) {
    return { data: { note: await this.conversations.addInternalNote(user.id, id, body?.body ?? "") } };
  }

  @Patch(":id/assignment")
  @UseGuards(BusinessAuthGuard)
  async assign(
    @Param("id") id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { userId?: string | null }
  ) {
    if (!body || !Object.prototype.hasOwnProperty.call(body, "userId")) {
      throw new BadRequestException("userId is required; use null to unassign.");
    }
    return { data: { assignment: await this.conversations.assignConversation(user.id, id, body.userId ?? null) } };
  }

  @Patch(":id/status")
  @UseGuards(BusinessAuthGuard)
  async updateStatus(
    @Param("id") id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { status?: string }
  ) {
    return { data: { conversation: await this.conversations.updateStatus(user.id, id, body?.status ?? "") } };
  }
}

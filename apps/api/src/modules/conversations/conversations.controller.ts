import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { BusinessAuthGuard } from "../auth/business-auth.guard";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { ConversationsService } from "./conversations.service";

@Controller("conversations")
@UseGuards(BusinessAuthGuard)
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser, @Query("status") status?: string) {
    return { data: { conversations: await this.conversations.listForUser(user.id, status) } };
  }

  @Get(":id")
  async detail(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return { data: await this.conversations.getForUser(user.id, id) };
  }

  @Post(":id/messages")
  async sendMessage(
    @Param("id") id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { body?: string }
  ) {
    return { data: { message: await this.conversations.sendAgentMessage(user.id, id, body?.body ?? "") } };
  }

  @Post(":id/notes")
  async addNote(
    @Param("id") id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { body?: string }
  ) {
    return { data: { note: await this.conversations.addInternalNote(user.id, id, body?.body ?? "") } };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id") id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { status?: string }
  ) {
    return { data: { conversation: await this.conversations.updateStatus(user.id, id, body?.status ?? "") } };
  }
}

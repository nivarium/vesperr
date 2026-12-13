import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { BusinessAuthGuard } from "../auth/business-auth.guard";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { WebsitesService } from "./websites.service";

@Controller("websites")
@UseGuards(BusinessAuthGuard)
export class WebsitesController {
  constructor(private readonly websites: WebsitesService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return { data: { websites: await this.websites.listForUser(user.id) } };
  }

  @Get(":id")
  async detail(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return { data: { website: await this.websites.getForUser(user.id, id) } };
  }
}

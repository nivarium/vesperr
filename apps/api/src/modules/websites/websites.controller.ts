import { Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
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

  @Post(":id/domains/:domainId/verification")
  async createDomainVerification(
    @Param("id") websiteId: string,
    @Param("domainId") domainId: string,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return { data: { verification: await this.websites.createDomainVerification(user.id, websiteId, domainId) } };
  }

  @Post(":id/domains/:domainId/verification/check")
  async verifyDomain(
    @Param("id") websiteId: string,
    @Param("domainId") domainId: string,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return { data: { verification: await this.websites.verifyDomain(user.id, websiteId, domainId) } };
  }
}

import { Body, Controller, Get, Headers, Param, Patch, UseGuards } from "@nestjs/common";
import { BusinessAuthGuard } from "../auth/business-auth.guard";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { WidgetService, WidgetUpdate } from "./widget.service";

@Controller()
export class WidgetController {
  constructor(private readonly widgets: WidgetService) {}

  @Get("websites/:websiteId/widget")
  @UseGuards(BusinessAuthGuard)
  async getBusinessConfig(
    @Param("websiteId") websiteId: string,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return { data: await this.widgets.getBusinessConfig(user.id, websiteId) };
  }

  @Patch("websites/:websiteId/widget")
  @UseGuards(BusinessAuthGuard)
  async updateBusinessConfig(
    @Param("websiteId") websiteId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: WidgetUpdate
  ) {
    return { data: await this.widgets.updateBusinessConfig(user.id, websiteId, input) };
  }

  @Get("public/widget/:websiteId/config")
  async getPublicConfig(
    @Param("websiteId") websiteId: string,
    @Headers("origin") origin?: string
  ) {
    return { data: await this.widgets.getPublicConfig(websiteId, origin) };
  }
}

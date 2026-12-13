import { BadRequestException, Body, Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import { AdminAuthGuard } from "../auth/admin-auth.guard";
import { AdminIdentity, CurrentAdmin } from "../auth/current-admin.decorator";
import { AdminWebsitesService } from "./admin-websites.service";

@Controller("admin/websites")
@UseGuards(AdminAuthGuard)
export class AdminWebsitesController {
  constructor(private readonly websites: AdminWebsitesService) {}

  @Get()
  async list(@Query("status") status?: string) {
    const allowed = ["pending_review", "approved", "rejected"];
    if (status && !allowed.includes(status)) throw new BadRequestException("Invalid website status.");
    return { data: { websites: await this.websites.list(status) } };
  }

  @Patch(":id/review")
  async review(
    @Param("id") id: string,
    @Body() body: { decision?: unknown; note?: unknown },
    @CurrentAdmin() admin: AdminIdentity
  ) {
    if (!["approve", "reject"].includes(String(body?.decision)) ||
      (body.note !== undefined && typeof body.note !== "string")) {
      throw new BadRequestException("Decision must be approve or reject.");
    }
    const result = await this.websites.review({
      websiteId: id,
      actorId: admin.id,
      decision: body.decision as "approve" | "reject",
      note: body.note as string | undefined
    });
    return { data: { result } };
  }
}

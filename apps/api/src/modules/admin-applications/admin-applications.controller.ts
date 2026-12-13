import { Body, Controller, Get, Param, Patch, Query, UseGuards, BadRequestException } from "@nestjs/common";
import { AdminAuthGuard } from "../auth/admin-auth.guard";
import { AdminIdentity, CurrentAdmin } from "../auth/current-admin.decorator";
import { AdminApplicationsService } from "./admin-applications.service";

@Controller("admin/applications")
@UseGuards(AdminAuthGuard)
export class AdminApplicationsController {
  constructor(private readonly applications: AdminApplicationsService) {}

  @Get()
  async list(@Query("status") status?: string) {
    const allowed = ["submitted", "under_review", "information_requested", "approved", "rejected"];
    if (status && !allowed.includes(status)) throw new BadRequestException("Invalid application status.");
    return { data: { applications: await this.applications.list(status) } };
  }

  @Get(":id")
  async detail(@Param("id") id: string) {
    return { data: { application: await this.applications.detail(id) } };
  }

  @Patch(":id/decision")
  async decide(
    @Param("id") id: string,
    @Body() body: { decision?: unknown; note?: unknown },
    @CurrentAdmin() admin: AdminIdentity
  ) {
    if (!["approve", "reject", "request_info"].includes(String(body?.decision)) ||
      (body.note !== undefined && typeof body.note !== "string")) {
      throw new BadRequestException("Decision must be approve, reject or request_info.");
    }
    const result = await this.applications.decide({
      applicationId: id, actorId: admin.id,
      decision: body.decision as "approve" | "reject" | "request_info",
      note: body.note as string | undefined
    });
    return { data: { result } };
  }
}

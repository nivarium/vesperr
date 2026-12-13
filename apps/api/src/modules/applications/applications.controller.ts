import { BadRequestException, Body, Controller, Post } from "@nestjs/common";
import { ApplicationsService } from "./applications.service";

type ApplicationBody = {
  applicantName?: unknown;
  email?: unknown;
  desiredPlan?: unknown;
  businessName?: unknown;
  message?: unknown;
  websites?: unknown;
};

@Controller("applications")
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Post()
  async submit(@Body() body: ApplicationBody) {
    if (
      typeof body?.applicantName !== "string" ||
      typeof body.email !== "string" ||
      typeof body.desiredPlan !== "string" ||
      !Array.isArray(body.websites) ||
      !body.websites.every((site) => typeof site === "string") ||
      (body.businessName !== undefined && typeof body.businessName !== "string") ||
      (body.message !== undefined && typeof body.message !== "string")
    ) {
      throw new BadRequestException({
        error: {
          code: "VALIDATION_ERROR",
          message: "Applicant name, email, plan and website URL list are required."
        }
      });
    }
    const result = await this.applications.submit({
      applicantName: body.applicantName,
      email: body.email,
      desiredPlan: body.desiredPlan,
      websites: body.websites,
      businessName: body.businessName as string | undefined,
      message: body.message as string | undefined
    });
    return { data: { application: result } };
  }
}

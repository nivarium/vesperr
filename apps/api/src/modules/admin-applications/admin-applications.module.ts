import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminAuthGuard } from "../auth/admin-auth.guard";
import { AdminApplicationsController } from "./admin-applications.controller";
import { AdminApplicationsService } from "./admin-applications.service";

@Module({
  imports: [AuthModule],
  controllers: [AdminApplicationsController],
  providers: [AdminAuthGuard, AdminApplicationsService]
})
export class AdminApplicationsModule {}

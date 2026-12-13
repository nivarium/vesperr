import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminWebsitesController } from "./admin-websites.controller";
import { AdminWebsitesService } from "./admin-websites.service";
import { AdminAuthGuard } from "../auth/admin-auth.guard";

@Module({
  imports: [AuthModule],
  controllers: [AdminWebsitesController],
  providers: [AdminWebsitesService, AdminAuthGuard]
})
export class AdminWebsitesModule {}

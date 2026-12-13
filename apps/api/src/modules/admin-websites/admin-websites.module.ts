import { Module } from "@nestjs/common";
import { AdminWebsitesController } from "./admin-websites.controller";
import { AdminWebsitesService } from "./admin-websites.service";
import { AdminAuthGuard } from "../auth/admin-auth.guard";

@Module({
  controllers: [AdminWebsitesController],
  providers: [AdminWebsitesService, AdminAuthGuard]
})
export class AdminWebsitesModule {}

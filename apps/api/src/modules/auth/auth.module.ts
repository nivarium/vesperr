import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { BusinessAuthGuard } from "./business-auth.guard";

@Module({
  controllers: [AuthController],
  providers: [AuthService, BusinessAuthGuard],
  exports: [AuthService, BusinessAuthGuard]
})
export class AuthModule {}

import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { WidgetController } from "./widget.controller";
import { WidgetService } from "./widget.service";

@Module({
  imports: [AuthModule],
  controllers: [WidgetController],
  providers: [WidgetService]
})
export class WidgetModule {}

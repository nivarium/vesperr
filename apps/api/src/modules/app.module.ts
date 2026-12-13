import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "../database/database.module";
import { AccountsModule } from "./accounts/accounts.module";
import { ApplicationsModule } from "./applications/applications.module";
import { AdminApplicationsModule } from "./admin-applications/admin-applications.module";
import { AdminWebsitesModule } from "./admin-websites/admin-websites.module";
import { AuthModule } from "./auth/auth.module";
import { HealthModule } from "./health/health.module";
import { WebsitesModule } from "./websites/websites.module";
import { WidgetModule } from "./widget/widget.module";
import { ConversationsModule } from "./conversations/conversations.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: [".env", "../../.env"] }),
    DatabaseModule,
    AuthModule,
    AccountsModule,
    ApplicationsModule,
    AdminApplicationsModule,
    AdminWebsitesModule,
    WebsitesModule,
    WidgetModule,
    ConversationsModule,
    HealthModule
  ]
})
export class AppModule {}

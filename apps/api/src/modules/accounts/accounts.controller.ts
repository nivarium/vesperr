import { Controller, Get, UseGuards } from "@nestjs/common";
import { BusinessAuthGuard } from "../auth/business-auth.guard";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { AccountsService } from "./accounts.service";

@Controller("accounts")
@UseGuards(BusinessAuthGuard)
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    const accounts = await this.accounts.listForUser(user.id);
    return { data: { accounts } };
  }
}

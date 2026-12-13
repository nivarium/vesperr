import { Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { businesses, businessMemberships } from "../../database/schema";

@Injectable()
export class AccountsService {
  constructor(private readonly database: DatabaseService) {}

  async listForUser(userId: string) {
    return this.database.db
      .select({
        id: businesses.id,
        name: businesses.name,
        slug: businesses.slug,
        status: businesses.status,
        role: businessMemberships.role
      })
      .from(businessMemberships)
      .innerJoin(businesses, eq(businessMemberships.businessId, businesses.id))
      .where(eq(businessMemberships.userId, userId));
  }
}

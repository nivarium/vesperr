import { Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { businessMemberships, websiteDomains, websites } from "../../database/schema";

@Injectable()
export class WebsitesService {
  constructor(private readonly database: DatabaseService) {}

  async listForUser(userId: string) {
    const rows = await this.database.db.select({
      id: websites.id,
      businessId: websites.businessId,
      name: websites.name,
      primaryUrl: websites.primaryUrl,
      status: websites.status,
      createdAt: websites.createdAt,
      role: businessMemberships.role
    }).from(websites)
      .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
      .where(and(
        eq(businessMemberships.userId, userId),
        eq(businessMemberships.isActive, true)
      ));
    return Promise.all(rows.map(async (site) => ({
      ...site,
      domains: await this.database.db.select({
        hostname: websiteDomains.hostname,
        verificationStatus: websiteDomains.verificationStatus,
        verifiedAt: websiteDomains.verifiedAt
      }).from(websiteDomains).where(eq(websiteDomains.websiteId, site.id))
    })));
  }

  async getForUser(userId: string, websiteId: string) {
    const sites = await this.database.db.select({
      id: websites.id,
      businessId: websites.businessId,
      name: websites.name,
      primaryUrl: websites.primaryUrl,
      status: websites.status
    }).from(websites)
      .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
      .where(and(
        eq(websites.id, websiteId),
        eq(businessMemberships.userId, userId),
        eq(businessMemberships.isActive, true)
      )).limit(1);
    if (!sites[0]) throw new NotFoundException("Website not found.");
    const domains = await this.database.db.select({
      hostname: websiteDomains.hostname,
      verificationStatus: websiteDomains.verificationStatus,
      verifiedAt: websiteDomains.verifiedAt
    }).from(websiteDomains).where(eq(websiteDomains.websiteId, websiteId));
    return { ...sites[0], domains };
  }
}

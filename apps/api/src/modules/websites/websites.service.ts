import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { resolveTxt } from "node:dns/promises";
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
        id: websiteDomains.id,
        hostname: websiteDomains.hostname,
        isPrimary: websiteDomains.isPrimary,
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
      id: websiteDomains.id,
      hostname: websiteDomains.hostname,
      isPrimary: websiteDomains.isPrimary,
      verificationStatus: websiteDomains.verificationStatus,
      verifiedAt: websiteDomains.verifiedAt
    }).from(websiteDomains).where(eq(websiteDomains.websiteId, websiteId));
    return { ...sites[0], domains };
  }

  async createDomainVerification(userId: string, websiteId: string, domainId: string) {
    const domain = await this.findAuthorizedDomain(userId, websiteId, domainId);
    if (domain.verificationStatus === "verified") {
      throw new BadRequestException("This domain is already verified.");
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await this.database.db.update(websiteDomains)
      .set({ verificationTokenHash: tokenHash, verificationStatus: "pending" })
      .where(eq(websiteDomains.id, domainId));

    return {
      domainId,
      hostname: domain.hostname,
      recordType: "TXT",
      recordName: `_vesper-verification.${domain.hostname}`,
      recordValue: `vesper-verification=${token}`
    };
  }

  async verifyDomain(userId: string, websiteId: string, domainId: string) {
    const domain = await this.findAuthorizedDomain(userId, websiteId, domainId);
    if (domain.verificationStatus === "verified") {
      return { domainId, hostname: domain.hostname, verificationStatus: "verified" };
    }
    if (!domain.verificationTokenHash) {
      throw new BadRequestException("Create a verification record before checking DNS.");
    }

    const recordName = `_vesper-verification.${domain.hostname}`;
    let records: string[] = [];
    try {
      const answers = await resolveTxt(recordName);
      records = answers.map((parts) => parts.join(""));
    } catch {
      throw new BadRequestException("The DNS TXT record was not found. Check the record name and value, then try again.");
    }

    const matching = records.find((record) => record.startsWith("vesper-verification="));
    if (!matching) {
      throw new BadRequestException("The DNS TXT record does not contain a VESPER verification value.");
    }
    const suppliedToken = matching.slice("vesper-verification=".length);
    const suppliedHash = createHash("sha256").update(suppliedToken).digest("hex");
    if (suppliedHash !== domain.verificationTokenHash) {
      throw new BadRequestException("The DNS TXT value does not match the latest verification token.");
    }

    const verifiedAt = new Date();
    await this.database.db.update(websiteDomains)
      .set({ verificationStatus: "verified", verifiedAt })
      .where(eq(websiteDomains.id, domainId));
    return { domainId, hostname: domain.hostname, verificationStatus: "verified", verifiedAt };
  }

  private async findAuthorizedDomain(userId: string, websiteId: string, domainId: string) {
    const rows = await this.database.db.select({
      id: websiteDomains.id,
      hostname: websiteDomains.hostname,
      verificationStatus: websiteDomains.verificationStatus,
      verificationTokenHash: websiteDomains.verificationTokenHash
    }).from(websiteDomains)
      .innerJoin(websites, eq(websiteDomains.websiteId, websites.id))
      .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
      .where(and(
        eq(websiteDomains.id, domainId),
        eq(websiteDomains.websiteId, websiteId),
        eq(businessMemberships.userId, userId),
        eq(businessMemberships.isActive, true)
      )).limit(1);
    if (!rows[0]) throw new NotFoundException("Domain not found.");
    return rows[0];
  }
}

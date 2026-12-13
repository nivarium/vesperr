import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { adminActions, businesses, websiteDomains, websites } from "../../database/schema";

@Injectable()
export class AdminWebsitesService {
  constructor(private readonly database: DatabaseService) {}

  async list(status?: string) {
    const rows = await this.database.db.select({
      id: websites.id,
      businessId: websites.businessId,
      businessName: businesses.name,
      name: websites.name,
      primaryUrl: websites.primaryUrl,
      status: websites.status,
      createdAt: websites.createdAt
    }).from(websites)
      .innerJoin(businesses, eq(websites.businessId, businesses.id))
      .where(status ? eq(websites.status, status) : undefined)
      .orderBy(desc(websites.createdAt)).limit(100);
    return Promise.all(rows.map(async (site) => ({
      ...site,
      domains: await this.database.db.select({
        hostname: websiteDomains.hostname,
        verificationStatus: websiteDomains.verificationStatus,
        verifiedAt: websiteDomains.verifiedAt
      }).from(websiteDomains).where(eq(websiteDomains.websiteId, site.id))
    })));
  }

  async review(input: { websiteId: string; actorId: string; decision: "approve" | "reject"; note?: string }) {
    const rows = await this.database.db.select().from(websites)
      .where(eq(websites.id, input.websiteId)).limit(1);
    const site = rows[0];
    if (!site) throw new NotFoundException("Website not found.");
    if (site.status !== "pending_review") {
      throw new BadRequestException("Only websites pending review can be decided.");
    }
    const now = new Date();
    const nextStatus = input.decision === "approve" ? "approved" : "rejected";
    await this.database.db.transaction(async (tx) => {
      const [updateResult] = await tx.update(websites).set({ status: nextStatus, updatedAt: now })
        .where(and(eq(websites.id, input.websiteId), eq(websites.status, "pending_review")));
      if (Number((updateResult as { affectedRows?: number }).affectedRows ?? 0) !== 1) {
        throw new BadRequestException("This website was changed by another reviewer. Refresh and try again.");
      }
      await tx.insert(adminActions).values({
        id: randomUUID(),
        actorUserId: input.actorId,
        action: `website.${input.decision}`,
        targetType: "website",
        targetId: input.websiteId,
        metadata: JSON.stringify({ note: input.note?.trim().slice(0, 4000) || null }),
        createdAt: now
      });
    });
    return { websiteId: input.websiteId, status: nextStatus };
  }
}

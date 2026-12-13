import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { adminActions, applicationCreationLinks, applicationReviews, applicationWebsiteSubmissions, applications } from "../../database/schema";

@Injectable()
export class AdminApplicationsService {
  constructor(private readonly database: DatabaseService) {}

  async list(status?: string) {
    const rows = await this.database.db.select().from(applications)
      .where(status ? eq(applications.status, status) : undefined)
      .orderBy(desc(applications.createdAt)).limit(100);
    return Promise.all(rows.map(async (application) => ({
      ...application,
      websites: await this.database.db.select().from(applicationWebsiteSubmissions)
        .where(eq(applicationWebsiteSubmissions.applicationId, application.id))
    })));
  }

  async detail(id: string) {
    const rows = await this.database.db.select().from(applications).where(eq(applications.id, id)).limit(1);
    if (!rows[0]) throw new NotFoundException("Application not found.");
    const [websites, reviews] = await Promise.all([
      this.database.db.select().from(applicationWebsiteSubmissions).where(eq(applicationWebsiteSubmissions.applicationId, id)),
      this.database.db.select().from(applicationReviews).where(eq(applicationReviews.applicationId, id)).orderBy(desc(applicationReviews.createdAt))
    ]);
    return { ...rows[0], websites, reviews };
  }

  async decide(input: { applicationId: string; actorId: string; decision: "approve" | "reject" | "request_info"; note?: string }) {
    const application = await this.detail(input.applicationId);
    if (["approved", "rejected"].includes(application.status)) {
      throw new BadRequestException("This application has already been finalized.");
    }
    const now = new Date();
    const nextStatus = input.decision === "approve" ? "approved" : input.decision === "reject" ? "rejected" : "information_requested";
    let oneTimeLinkToken: string | undefined;
    let expiresAt: Date | undefined;
    await this.database.db.transaction(async (tx) => {
      const [updateResult] = await tx.update(applications)
        .set({ status: nextStatus, reviewedAt: now, updatedAt: now })
        .where(and(eq(applications.id, input.applicationId), eq(applications.status, application.status)));
      if (Number((updateResult as { affectedRows?: number }).affectedRows ?? 0) !== 1) {
        throw new BadRequestException("This application was changed by another reviewer. Refresh and try again.");
      }
      await tx.insert(applicationReviews).values({
        id: randomUUID(), applicationId: input.applicationId, reviewerUserId: input.actorId,
        decision: input.decision, internalNote: input.note?.trim().slice(0, 4000) || null, createdAt: now
      });
      await tx.insert(adminActions).values({
        id: randomUUID(), actorUserId: input.actorId, action: `application.${input.decision}`,
        targetType: "application", targetId: input.applicationId,
        metadata: JSON.stringify({ note: input.note?.trim().slice(0, 4000) || null }), createdAt: now
      });
      if (input.decision === "approve") {
        oneTimeLinkToken = randomBytes(32).toString("base64url");
        expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
        await tx.insert(applicationCreationLinks).values({
          id: randomUUID(), applicationId: input.applicationId,
          tokenHash: createHash("sha256").update(oneTimeLinkToken).digest("hex"),
          expiresAt, consumedAt: null, createdAt: now
        });
      }
    });
    return {
      applicationId: input.applicationId,
      status: nextStatus,
      ...(oneTimeLinkToken ? { oneTimeLinkToken, expiresAt: expiresAt?.toISOString(), delivery: "manual_pending_provider" } : {})
    };
  }
}

import { BadRequestException, Injectable, NotFoundException, TooManyRequestsException } from "@nestjs/common";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { businessMemberships, conversationInternalNotes, conversations, messages, publicWidgetRateLimits, users, visitors, websiteDomains, websites, widgetConfigs } from "../../database/schema";

@Injectable()
export class ConversationsService {
  private cleanupCounter = 0;

  constructor(private readonly database: DatabaseService) {}

  async listForUser(userId: string, status?: string) {
    if (status && !["open", "resolved", "archived"].includes(status)) {
      throw new BadRequestException("Invalid conversation status.");
    }
    const conditions = [
      eq(businessMemberships.userId, userId),
      eq(businessMemberships.isActive, true)
    ];
    if (status) conditions.push(eq(conversations.status, status));
    const rows = await this.database.db.select({
      id: conversations.id,
      websiteId: conversations.websiteId,
      websiteName: websites.name,
      visitorId: visitors.id,
      visitorName: visitors.displayName,
      visitorEmail: visitors.email,
      status: conversations.status,
      assignedToUserId: conversations.assignedToUserId,
      subject: conversations.subject,
      lastMessageAt: conversations.lastMessageAt,
      createdAt: conversations.createdAt
    }).from(conversations)
      .innerJoin(websites, eq(conversations.websiteId, websites.id))
      .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
      .innerJoin(visitors, eq(conversations.visitorId, visitors.id))
      .where(and(...conditions))
      .orderBy(desc(conversations.lastMessageAt))
      .limit(100);
    const seen = new Set<string>();
    return rows.filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });
  }

  async getForUser(userId: string, conversationId: string) {
    const rows = await this.database.db.select({
      id: conversations.id,
      websiteId: conversations.websiteId,
      websiteName: websites.name,
      visitorId: visitors.id,
      visitorName: visitors.displayName,
      visitorEmail: visitors.email,
      status: conversations.status,
      assignedToUserId: conversations.assignedToUserId,
      subject: conversations.subject,
      lastMessageAt: conversations.lastMessageAt,
      createdAt: conversations.createdAt
    }).from(conversations)
      .innerJoin(websites, eq(conversations.websiteId, websites.id))
      .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
      .innerJoin(visitors, eq(conversations.visitorId, visitors.id))
      .where(and(
        eq(conversations.id, conversationId),
        eq(businessMemberships.userId, userId),
        eq(businessMemberships.isActive, true)
      )).limit(1);
    if (!rows[0]) throw new NotFoundException("Conversation not found.");
    const [conversationMessages, notes, assignees] = await Promise.all([
      this.database.db.select().from(messages)
        .where(eq(messages.conversationId, conversationId))
        .orderBy(messages.createdAt),
      this.database.db.select().from(conversationInternalNotes)
        .where(eq(conversationInternalNotes.conversationId, conversationId))
        .orderBy(conversationInternalNotes.createdAt),
      this.database.db.select({
        id: users.id,
        displayName: users.displayName,
        email: users.email,
        role: businessMemberships.role
      }).from(conversations)
        .innerJoin(websites, eq(conversations.websiteId, websites.id))
        .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
        .innerJoin(users, eq(businessMemberships.userId, users.id))
        .where(and(
          eq(conversations.id, conversationId),
          eq(businessMemberships.isActive, true)
        )).limit(100)
    ]);
    return { conversation: rows[0], messages: conversationMessages, internalNotes: notes, assignees };
  }

  async sendAgentMessage(userId: string, conversationId: string, rawBody: string) {
    const body = this.validateBody(rawBody);
    await this.assertAccess(userId, conversationId);
    const now = new Date();
    const id = randomUUID();
    await this.database.db.transaction(async (tx) => {
      await tx.insert(messages).values({
        id, conversationId, senderType: "agent", senderUserId: userId, body, createdAt: now
      });
      await tx.update(conversations).set({
        lastMessageAt: now,
        updatedAt: now,
        status: "open",
        resolvedAt: null
      }).where(eq(conversations.id, conversationId));
    });
    return { id, conversationId, senderType: "agent", senderUserId: userId, body, createdAt: now };
  }

  async addInternalNote(userId: string, conversationId: string, rawBody: string) {
    const body = this.validateBody(rawBody);
    await this.assertAccess(userId, conversationId);
    const now = new Date();
    const note = {
      id: randomUUID(), conversationId, authorUserId: userId, body, createdAt: now, updatedAt: now
    };
    await this.database.db.insert(conversationInternalNotes).values(note);
    return note;
  }


  async assignConversation(userId: string, conversationId: string, assigneeUserId: string | null) {
    await this.assertAccess(userId, conversationId);
    if (assigneeUserId !== null) {
      if (typeof assigneeUserId !== "string" || assigneeUserId.length === 0 || assigneeUserId.length > 36) {
        throw new BadRequestException("A valid assignee user ID is required.");
      }
      const eligible = await this.database.db.select({ userId: businessMemberships.userId })
        .from(conversations)
        .innerJoin(websites, eq(conversations.websiteId, websites.id))
        .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
        .where(and(
          eq(conversations.id, conversationId),
          eq(businessMemberships.userId, assigneeUserId),
          eq(businessMemberships.isActive, true)
        )).limit(1);
      if (!eligible[0]) throw new BadRequestException("Assignee must be an active member of this business.");
    }
    const now = new Date();
    await this.database.db.update(conversations).set({
      assignedToUserId: assigneeUserId,
      updatedAt: now
    }).where(eq(conversations.id, conversationId));
    return { id: conversationId, assignedToUserId: assigneeUserId, updatedAt: now };
  }

  async updateStatus(userId: string, conversationId: string, status: string) {
    if (!["open", "resolved", "archived"].includes(status)) {
      throw new BadRequestException("Status must be open, resolved, or archived.");
    }
    await this.assertAccess(userId, conversationId);
    const now = new Date();
    await this.database.db.update(conversations).set({
      status,
      resolvedAt: status === "resolved" ? now : null,
      archivedAt: status === "archived" ? now : null,
      updatedAt: now
    }).where(eq(conversations.id, conversationId));
    return { id: conversationId, status, updatedAt: now };
  }


  async createPublicConversation(
    websiteId: string,
    origin: string | undefined,
    clientIp: string,
    input: { visitorToken?: string; displayName?: string; email?: string; message?: string }
  ) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new BadRequestException("Invalid conversation payload.");
    }
    const hostname = this.validateOrigin(origin);
    await this.assertPublicWidget(websiteId, hostname);
    await this.consumePublicRateLimit(websiteId, clientIp, "create", 8, 60_000);
    const body = this.validateBody(input.message ?? "");
    const displayName = this.validateOptionalText(input.displayName, 160, "displayName");
    const email = this.validateEmail(input.email);
    let visitorToken = input.visitorToken;
    if (visitorToken !== undefined) this.validateVisitorToken(visitorToken);
    const now = new Date();
    let visitorId: string;
    if (visitorToken) {
      const hash = createHash("sha256").update(visitorToken).digest("hex");
      const found = await this.database.db.select({ id: visitors.id })
        .from(visitors)
        .where(and(eq(visitors.websiteId, websiteId), eq(visitors.visitorTokenHash, hash)))
        .limit(1);
      if (!found[0]) throw new BadRequestException("Invalid visitor session.");
      visitorId = found[0].id;
      await this.database.db.update(visitors).set({
        lastSeenAt: now,
        updatedAt: now,
        ...(displayName ? { displayName } : {}),
        ...(email ? { email } : {})
      }).where(eq(visitors.id, visitorId));
    } else {
      visitorToken = randomBytes(32).toString("hex");
      visitorId = randomUUID();
    }

    const conversationId = randomUUID();
    const messageId = randomUUID();
    const visitorHash = createHash("sha256").update(visitorToken).digest("hex");
    await this.database.db.transaction(async (tx) => {
      if (!input.visitorToken) {
        await tx.insert(visitors).values({
          id: visitorId, websiteId, visitorTokenHash: visitorHash,
          displayName: displayName ?? null,
          email: email ?? null,
          firstSeenAt: now, lastSeenAt: now, createdAt: now, updatedAt: now
        });
      }
      await tx.insert(conversations).values({
        id: conversationId, websiteId, visitorId, status: "open",
        assignedToUserId: null, subject: null, lastMessageAt: now,
        resolvedAt: null, archivedAt: null, createdAt: now, updatedAt: now
      });
      await tx.insert(messages).values({
        id: messageId, conversationId, senderType: "visitor",
        senderUserId: null, body, createdAt: now
      });
    });
    return {
      conversationId,
      visitorToken: input.visitorToken ? undefined : visitorToken,
      message: { id: messageId, body, senderType: "visitor", createdAt: now }
    };
  }


  async getPublicMessages(
    websiteId: string,
    conversationId: string,
    origin: string | undefined,
    visitorToken: string,
    clientIp: string
  ) {
    const hostname = this.validateOrigin(origin);
    await this.assertPublicWidget(websiteId, hostname);
    await this.consumePublicRateLimit(websiteId, clientIp, "read", 60, 60_000);
    this.validateVisitorToken(visitorToken);
    const tokenHash = createHash("sha256").update(visitorToken).digest("hex");
    const authorized = await this.database.db.select({ id: conversations.id })
      .from(conversations)
      .innerJoin(visitors, eq(conversations.visitorId, visitors.id))
      .where(and(
        eq(conversations.id, conversationId),
        eq(conversations.websiteId, websiteId),
        eq(visitors.visitorTokenHash, tokenHash)
      )).limit(1);
    if (!authorized[0]) throw new NotFoundException("Conversation not found.");
    return this.database.db.select({
      id: messages.id,
      senderType: messages.senderType,
      body: messages.body,
      createdAt: messages.createdAt
    }).from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt)
      .limit(200);
  }

  async replyFromVisitor(
    websiteId: string,
    conversationId: string,
    origin: string | undefined,
    visitorToken: string,
    rawBody: string,
    clientIp: string
  ) {
    const hostname = this.validateOrigin(origin);
    await this.assertPublicWidget(websiteId, hostname);
    await this.consumePublicRateLimit(websiteId, clientIp, "reply", 30, 60_000);
    const body = this.validateBody(rawBody);
    this.validateVisitorToken(visitorToken);
    const tokenHash = createHash("sha256").update(visitorToken).digest("hex");
    const rows = await this.database.db.select({
      conversationId: conversations.id,
      visitorId: visitors.id
    }).from(conversations)
      .innerJoin(visitors, eq(conversations.visitorId, visitors.id))
      .where(and(
        eq(conversations.id, conversationId),
        eq(conversations.websiteId, websiteId),
        eq(visitors.websiteId, websiteId),
        eq(visitors.visitorTokenHash, tokenHash)
      )).limit(1);
    if (!rows[0]) throw new NotFoundException("Conversation not found.");
    const now = new Date();
    const message = {
      id: randomUUID(), conversationId, senderType: "visitor",
      senderUserId: null, body, createdAt: now
    };
    await this.database.db.transaction(async (tx) => {
      await tx.insert(messages).values(message);
      await tx.update(conversations).set({ lastMessageAt: now, updatedAt: now, status: "open", resolvedAt: null })
        .where(eq(conversations.id, conversationId));
      await tx.update(visitors).set({ lastSeenAt: now, updatedAt: now })
        .where(eq(visitors.id, rows[0].visitorId));
    });
    return { message };
  }


  private async consumePublicRateLimit(
    websiteId: string,
    clientIp: string,
    action: string,
    maximum: number,
    windowMs: number
  ) {
    const now = new Date();
    const bucket = Math.floor(now.getTime() / windowMs);
    const id = createHmac("sha256", process.env.RATE_LIMIT_HASH_SECRET ?? process.env.DATABASE_URL ?? "vesper-development-rate-limit-key")
      .update(`${websiteId}:${action}:${clientIp}:${bucket}`)
      .digest("hex");
    const expiresAt = new Date((bucket + 2) * windowMs);
    await this.database.db.insert(publicWidgetRateLimits).values({
      id, hits: 1, expiresAt, createdAt: now
    }).onDuplicateKeyUpdate({
      set: { hits: sql`${publicWidgetRateLimits.hits} + 1` }
    });
    const [counter] = await this.database.db.select({ hits: publicWidgetRateLimits.hits })
      .from(publicWidgetRateLimits)
      .where(eq(publicWidgetRateLimits.id, id))
      .limit(1);
    if (this.cleanupCounter++ % 200 === 0) {
      await this.database.db.delete(publicWidgetRateLimits)
        .where(lt(publicWidgetRateLimits.expiresAt, now));
    }
    if (!counter || counter.hits > maximum) {
      throw new TooManyRequestsException("Too many widget requests. Please try again shortly.");
    }
  }

  private validateVisitorToken(value: unknown): asserts value is string {
    if (typeof value !== "string" || !/^[a-f0-9]{64}$/i.test(value)) {
      throw new BadRequestException("A valid visitor token is required.");
    }
  }

  private validateOptionalText(value: unknown, maxLength: number, field: string): string | undefined {
    if (value === undefined || value === null || value === "") return undefined;
    if (typeof value !== "string") {
      throw new BadRequestException(`${field} must be a string.`);
    }
    const normalized = value.trim();
    if (normalized.length === 0 || normalized.length > maxLength) {
      throw new BadRequestException(`${field} must contain 1-${maxLength} characters.`);
    }
    return normalized;
  }

  private validateEmail(value: unknown): string | undefined {
    const email = this.validateOptionalText(value, 320, "email");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException("email must be a valid email address.");
    }
    return email?.toLowerCase();
  }

  private validateOrigin(origin: string | undefined) {
    if (!origin) throw new BadRequestException("Website origin is required.");
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") throw new Error("HTTPS required");
      return parsed.hostname.toLowerCase();
    } catch {
      throw new BadRequestException("Invalid website origin.");
    }
  }

  private async assertPublicWidget(websiteId: string, hostname: string) {
    const sites = await this.database.db.select({ id: websites.id })
      .from(websites).where(and(eq(websites.id, websiteId), eq(websites.status, "approved"))).limit(1);
    if (!sites[0]) throw new NotFoundException("Widget is not available.");
    const [domains, configs] = await Promise.all([
      this.database.db.select({ id: websiteDomains.id }).from(websiteDomains).where(and(
        eq(websiteDomains.websiteId, websiteId),
        eq(websiteDomains.hostname, hostname),
        eq(websiteDomains.verificationStatus, "verified")
      )).limit(1),
      this.database.db.select({ isEnabled: widgetConfigs.isEnabled }).from(widgetConfigs)
        .where(eq(widgetConfigs.websiteId, websiteId)).limit(1)
    ]);
    if (!domains[0]) throw new BadRequestException("This website origin is not verified.");
    if (configs[0] && !configs[0].isEnabled) throw new NotFoundException("Widget is disabled.");
  }

  private async assertAccess(userId: string, conversationId: string) {
    const rows = await this.database.db.select({ id: conversations.id })
      .from(conversations)
      .innerJoin(websites, eq(conversations.websiteId, websites.id))
      .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
      .where(and(
        eq(conversations.id, conversationId),
        eq(businessMemberships.userId, userId),
        eq(businessMemberships.isActive, true)
      )).limit(1);
    if (!rows[0]) throw new NotFoundException("Conversation not found.");
  }

  private validateBody(rawBody: string) {
    if (typeof rawBody !== "string" || rawBody.trim().length === 0 || rawBody.length > 5000) {
      throw new BadRequestException("Message must contain 1-5000 characters.");
    }
    return rawBody.trim();
  }
}

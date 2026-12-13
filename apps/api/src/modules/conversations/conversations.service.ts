import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { businessMemberships, conversationInternalNotes, conversations, messages, visitors, websites } from "../../database/schema";

@Injectable()
export class ConversationsService {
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
    const [conversationMessages, notes] = await Promise.all([
      this.database.db.select().from(messages)
        .where(eq(messages.conversationId, conversationId))
        .orderBy(messages.createdAt),
      this.database.db.select().from(conversationInternalNotes)
        .where(eq(conversationInternalNotes.conversationId, conversationId))
        .orderBy(conversationInternalNotes.createdAt)
    ]);
    return { conversation: rows[0], messages: conversationMessages, internalNotes: notes };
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

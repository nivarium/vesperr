import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { businessMemberships, websiteDomains, websites, widgetConfigs } from "../../database/schema";

export type WidgetUpdate = Partial<{
  isEnabled: boolean;
  primaryColor: string;
  position: "left" | "right";
  launcherText: string;
  welcomeMessage: string;
  offlineMessage: string;
  showBranding: boolean;
}>;

@Injectable()
export class WidgetService {
  constructor(private readonly database: DatabaseService) {}

  async getBusinessConfig(userId: string, websiteId: string) {
    await this.assertWebsiteAccess(userId, websiteId);
    return { config: await this.ensureConfig(websiteId) };
  }

  async updateBusinessConfig(userId: string, websiteId: string, input: WidgetUpdate) {
    await this.assertWebsiteAccess(userId, websiteId);
    this.validate(input);
    const current = await this.ensureConfig(websiteId);
    const patch = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
    if (Object.keys(patch).length) {
      await this.database.db.update(widgetConfigs)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(widgetConfigs.id, current.id));
    }
    return { config: await this.ensureConfig(websiteId) };
  }

  async getPublicConfig(websiteId: string, origin: string | undefined) {
    if (!origin) throw new ForbiddenException("A valid website origin is required.");
    let hostname: string;
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
        throw new Error("HTTPS is required.");
      }
      hostname = parsed.hostname.toLowerCase();
    } catch {
      throw new ForbiddenException("Invalid widget origin.");
    }

    const siteRows = await this.database.db.select({
      id: websites.id,
      status: websites.status
    }).from(websites).where(eq(websites.id, websiteId)).limit(1);
    const site = siteRows[0];
    if (!site || site.status !== "approved") throw new NotFoundException("Widget is not available.");

    const domains = await this.database.db.select({ hostname: websiteDomains.hostname })
      .from(websiteDomains)
      .where(and(
        eq(websiteDomains.websiteId, websiteId),
        eq(websiteDomains.verificationStatus, "verified")
      ));
    if (!domains.some((domain) => domain.hostname.toLowerCase() === hostname)) {
      throw new ForbiddenException("This origin is not verified for the website.");
    }

    const config = await this.ensureConfig(websiteId);
    if (!config.isEnabled) throw new NotFoundException("Widget is disabled.");
    return {
      websiteId,
      primaryColor: config.primaryColor,
      position: config.position,
      launcherText: config.launcherText,
      welcomeMessage: config.welcomeMessage,
      offlineMessage: config.offlineMessage,
      showBranding: config.showBranding
    };
  }

  private async assertWebsiteAccess(userId: string, websiteId: string) {
    const rows = await this.database.db.select({ id: websites.id })
      .from(websites)
      .innerJoin(businessMemberships, eq(websites.businessId, businessMemberships.businessId))
      .where(and(
        eq(websites.id, websiteId),
        eq(businessMemberships.userId, userId),
        eq(businessMemberships.isActive, true)
      )).limit(1);
    if (!rows[0]) throw new NotFoundException("Website not found.");
  }

  private async ensureConfig(websiteId: string) {
    const rows = await this.database.db.select().from(widgetConfigs)
      .where(eq(widgetConfigs.websiteId, websiteId)).limit(1);
    if (rows[0]) return rows[0];
    const now = new Date();
    await this.database.db.insert(widgetConfigs).values({
      id: randomUUID(),
      websiteId,
      isEnabled: true,
      primaryColor: "#111111",
      position: "right",
      launcherText: "Mesaj gönder",
      welcomeMessage: "Merhaba! Size nasıl yardımcı olabiliriz?",
      offlineMessage: "Mesajınızı bırakın, size en kısa sürede dönüş yapalım.",
      showBranding: true,
      createdAt: now,
      updatedAt: now
    });
    const created = await this.database.db.select().from(widgetConfigs)
      .where(eq(widgetConfigs.websiteId, websiteId)).limit(1);
    if (!created[0]) throw new NotFoundException("Widget configuration could not be created.");
    return created[0];
  }

  private validate(input: WidgetUpdate) {
    if (input.isEnabled !== undefined && typeof input.isEnabled !== "boolean") {
      throw new BadRequestException("isEnabled must be a boolean.");
    }
    if (input.showBranding !== undefined && typeof input.showBranding !== "boolean") {
      throw new BadRequestException("showBranding must be a boolean.");
    }
    if (input.primaryColor !== undefined && !/^#[0-9a-fA-F]{6}$/.test(input.primaryColor)) {
      throw new BadRequestException("primaryColor must be a six-digit hex color.");
    }
    if (input.position !== undefined && input.position !== "left" && input.position !== "right") {
      throw new BadRequestException("position must be left or right.");
    }
    for (const [key, value, max] of [
      ["launcherText", input.launcherText, 48],
      ["welcomeMessage", input.welcomeMessage, 500],
      ["offlineMessage", input.offlineMessage, 500]
    ] as const) {
      if (value !== undefined && (typeof value !== "string" || value.trim().length === 0 || value.length > max)) {
        throw new BadRequestException(`${key} must contain 1-${max} characters.`);
      }
    }
    const allowed = new Set(["isEnabled", "primaryColor", "position", "launcherText", "welcomeMessage", "offlineMessage", "showBranding"]);
    for (const key of Object.keys(input)) {
      if (!allowed.has(key)) throw new BadRequestException(`Unsupported widget setting: ${key}`);
    }
  }
}

import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import { and, eq, gt, isNull } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { applicationCreationLinks, applicationWebsiteSubmissions, applications, businesses, businessMemberships, userCredentials, users, websites, websiteDomains } from "../../database/schema";

const allowedPlans = new Set(["free", "standard", "pro", "ultra"]);

function normalizeWebsite(input: string): { url: string; host: string } {
  let parsed: URL;
  try {
    parsed = new URL(input.trim());
  } catch {
    throw new BadRequestException("One or more website URLs are invalid.");
  }
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    !parsed.hostname ||
    parsed.hostname === "localhost" ||
    parsed.hostname.endsWith(".localhost") ||
    parsed.hostname.endsWith(".local") ||
    /^127\./.test(parsed.hostname) ||
    /^10\./.test(parsed.hostname) ||
    /^192\.168\./.test(parsed.hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(parsed.hostname)
  ) {
    throw new BadRequestException("Website URLs must use a public HTTP or HTTPS address.");
  }
  return { url: parsed.toString(), host: parsed.hostname.toLowerCase() };
}

@Injectable()
export class ApplicationsService {
  constructor(private readonly database: DatabaseService) {}

  async completeAccount(input: { token: string; password: string }) {
    if (!input.token || input.token.length > 256 || input.password.length < 12 || input.password.length > 128) {
      throw new BadRequestException("A valid invitation token and a 12–128 character password are required.");
    }
    const tokenHash = createHash("sha256").update(input.token).digest("hex");
    const now = new Date();
    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    const userId = randomUUID();
    const businessId = randomUUID();
    const membershipId = randomUUID();

    try {
      await this.database.db.transaction(async (tx) => {
        const links = await tx.select({
          id: applicationCreationLinks.id,
          applicationId: applicationCreationLinks.applicationId
        }).from(applicationCreationLinks)
          .where(and(
            eq(applicationCreationLinks.tokenHash, tokenHash),
            isNull(applicationCreationLinks.consumedAt),
            gt(applicationCreationLinks.expiresAt, now)
          )).limit(1);
        const link = links[0];
        if (!link) throw new UnauthorizedException("This account-creation link is invalid, expired or already used.");

        const apps = await tx.select().from(applications)
          .where(eq(applications.id, link.applicationId)).limit(1);
        const application = apps[0];
        if (!application || application.status !== "approved") {
          throw new UnauthorizedException("This application is not approved for account creation.");
        }

        const [consumeResult] = await tx.update(applicationCreationLinks)
          .set({ consumedAt: now })
          .where(and(
            eq(applicationCreationLinks.id, link.id),
            isNull(applicationCreationLinks.consumedAt),
            gt(applicationCreationLinks.expiresAt, now)
          ));
        if (!consumeResult || Number((consumeResult as { affectedRows?: number }).affectedRows ?? 0) !== 1) {
          throw new UnauthorizedException("This account-creation link has already been used.");
        }

        const existing = await tx.select({ id: users.id }).from(users)
          .where(eq(users.email, application.email)).limit(1);
        if (existing.length) throw new ConflictException("An account already exists for this email address.");

        const submittedSites = await tx.select().from(applicationWebsiteSubmissions)
          .where(eq(applicationWebsiteSubmissions.applicationId, application.id));
        if (!submittedSites.length) {
          throw new BadRequestException("The approved application has no website submissions.");
        }

        const businessName = application.businessName?.trim() || application.applicantName;
        const baseSlug = businessName.toLowerCase()
          .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 88) || "business";
        const slug = `${baseSlug}-${businessId.slice(0, 8)}`;

        await tx.insert(users).values({
          id: userId, email: application.email, displayName: application.applicantName,
          emailVerifiedAt: null, isActive: true, createdAt: now, updatedAt: now
        });
        await tx.insert(userCredentials).values({
          userId, passwordHash, passwordChangedAt: now, createdAt: now, updatedAt: now
        });
        await tx.insert(businesses).values({
          id: businessId, name: businessName, slug, status: "active", createdAt: now, updatedAt: now
        });
        await tx.insert(businessMemberships).values({
          id: membershipId, businessId, userId, role: "owner", isActive: true, createdAt: now
        });

        for (const submittedSite of submittedSites) {
          const websiteId = randomUUID();
          const hostname = submittedSite.normalizedHost.toLowerCase();
          await tx.insert(websites).values({
            id: websiteId,
            businessId,
            name: hostname,
            primaryUrl: submittedSite.websiteUrl,
            status: "pending_review",
            createdAt: now,
            updatedAt: now
          });
          await tx.insert(websiteDomains).values({
            id: randomUUID(),
            websiteId,
            hostname,
            isPrimary: true,
            verificationStatus: "unverified",
            verificationTokenHash: null,
            verifiedAt: null,
            createdAt: now
          });
        }
      });
    } catch (error) {
      if (error instanceof ConflictException || error instanceof UnauthorizedException || error instanceof BadRequestException) throw error;
      throw error;
    }

    return { userId, businessId, status: "created" };
  }

  async submit(input: {
    applicantName: string;
    email: string;
    desiredPlan: string;
    businessName?: string;
    message?: string;
    websites: string[];
  }) {
    const name = input.applicantName.trim();
    const email = input.email.trim().toLowerCase();
    const plan = input.desiredPlan.toLowerCase();
    if (name.length < 2 || name.length > 160) {
      throw new BadRequestException("Applicant name must contain 2–160 characters.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
      throw new BadRequestException("A valid email address is required.");
    }
    if (!allowedPlans.has(plan)) {
      throw new BadRequestException("The selected plan is not supported.");
    }
    if (!Array.isArray(input.websites) || input.websites.length < 1 || input.websites.length > 10) {
      throw new BadRequestException("Submit between 1 and 10 website URLs.");
    }
    const websites = [...new Set(input.websites.map(normalizeWebsite).map((site) => site.url))];
    if (websites.length !== input.websites.length) {
      throw new BadRequestException("Duplicate website URLs are not allowed.");
    }
    const now = new Date();
    const applicationId = randomUUID();
    await this.database.db.transaction(async (tx) => {
      await tx.insert(applications).values({
        id: applicationId,
        applicantName: name,
        email,
        desiredPlan: plan,
        status: "submitted",
        businessName: input.businessName?.trim().slice(0, 180) || null,
        message: input.message?.trim().slice(0, 2000) || null,
        createdAt: now,
        updatedAt: now
      });
      await tx.insert(applicationWebsiteSubmissions).values(
        websites.map((websiteUrl) => ({
          id: randomUUID(),
          applicationId,
          websiteUrl,
          normalizedHost: new URL(websiteUrl).hostname.toLowerCase(),
          reviewStatus: "pending",
          createdAt: now
        }))
      );
    });
    return { id: applicationId, status: "submitted", createdAt: now.toISOString() };
  }
}

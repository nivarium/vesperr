import { BadRequestException, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { DatabaseService } from "../../database/database.service";
import { applicationWebsiteSubmissions, applications } from "../../database/schema";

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

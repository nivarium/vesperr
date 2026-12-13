import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";

@Controller("health")
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  async getHealth() {
    try {
      await this.database.ping();
      return {
        data: {
          status: "ok",
          services: { api: "ok", database: "ok" },
          timestamp: new Date().toISOString()
        }
      };
    } catch {
      throw new ServiceUnavailableException({
        error: {
          code: "DEPENDENCY_UNAVAILABLE",
          message: "A required service is unavailable."
        }
      });
    }
  }
}

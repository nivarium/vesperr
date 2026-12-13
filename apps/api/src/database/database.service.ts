import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { drizzle, MySql2Database } from "drizzle-orm/mysql2";
import { createPool, Pool } from "mysql2/promise";
import * as schema from "./schema";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool;
  readonly db: MySql2Database<typeof schema>;

  constructor(config: ConfigService) {
    this.pool = createPool({
      uri: config.getOrThrow<string>("DATABASE_URL"),
      connectionLimit: Number(config.get<string>("DATABASE_POOL_SIZE") ?? 10),
      enableKeepAlive: true,
      timezone: "Z",
      waitForConnections: true,
      queueLimit: 0
    });
    this.db = drizzle(this.pool, { schema, mode: "default" });
  }

  async ping(): Promise<void> {
    await this.pool.query("SELECT 1");
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}

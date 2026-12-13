import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { AppModule } from "./modules/app.module";
import { and, eq } from "drizzle-orm";
import { DatabaseService } from "./database/database.service";
import { websiteDomains, websites } from "./database/schema";

async function bootstrap() {
  const trustedProxyIps = (process.env.TRUSTED_PROXY_IPS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: true,
      trustProxy: trustedProxyIps.length > 0 ? trustedProxyIps : false
    })
  );

  app.setGlobalPrefix("api/v1");
  const database = app.get(DatabaseService);
  const appOrigin = process.env.APP_URL ?? "http://localhost:3000";
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || origin === appOrigin) {
        callback(null, origin === appOrigin);
        return;
      }
      let hostname: string;
      try {
        const parsed = new URL(origin);
        if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
          callback(null, false);
          return;
        }
        hostname = parsed.hostname.toLowerCase();
      } catch {
        callback(null, false);
        return;
      }
      void database.db.select({ id: websiteDomains.id })
        .from(websiteDomains)
        .innerJoin(websites, eq(websiteDomains.websiteId, websites.id))
        .where(and(
          eq(websiteDomains.hostname, hostname),
          eq(websiteDomains.verificationStatus, "verified"),
          eq(websites.status, "approved")
        ))
        .limit(1)
        .then((rows) => callback(null, rows.length > 0))
        .catch((error: Error) => callback(error, false));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key", "X-Vesper-Visitor-Token"]
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port, "0.0.0.0");
}

void bootstrap();

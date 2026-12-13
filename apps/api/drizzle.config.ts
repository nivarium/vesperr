import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/database/schema.ts",
  out: "./drizzle",
  dialect: "mysql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "mysql://vesper:vesper_dev_password@127.0.0.1:3306/vesper"
  },
  strict: true,
  verbose: true
});

import { defineConfig } from "drizzle-kit";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.DATABASE_URL) {
  const configDirectory = dirname(fileURLToPath(import.meta.url));
  const localEnvPath = resolve(configDirectory, ".env.local");
  if (existsSync(localEnvPath)) {
    process.loadEnvFile(localEnvPath);
  }
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL must be configured before running Drizzle commands");
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
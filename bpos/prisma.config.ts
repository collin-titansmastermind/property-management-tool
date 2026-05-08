import path from "path";
import fs from "fs";
import { defineConfig } from "prisma/config";

/**
 * Prisma v7 configuration file.
 *
 * In Prisma 7, connection URLs are no longer accepted in schema.prisma.
 * They must be provided here, under `datasource.url`.
 *
 * - DATABASE_URL  : pooled connection string (used by the PrismaClient at runtime)
 * - DIRECT_URL    : direct (non-pooled) connection string (used by Prisma Migrate)
 *
 * Next.js stores env vars in .env.local which Prisma doesn't auto-load,
 * so we load it manually below. On Vercel, env vars are injected directly.
 *
 * Run `npx prisma generate`        — regenerate the client into src/generated/prisma/
 * Run `npx prisma migrate dev`     — apply pending migrations (uses DIRECT_URL)
 * Run `npx prisma migrate deploy`  — apply migrations in production
 */

// Load .env.local so Prisma can access DIRECT_URL locally (Next.js convention)
const envLocalPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  for (const line of fs.readFileSync(envLocalPath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx);
    const val = trimmed.slice(eqIdx + 1);
    if (!process.env[key]) process.env[key] = val;
  }
}

export default defineConfig({
  schema: path.join(process.cwd(), "prisma", "schema.prisma"),
  datasource: {
    // DIRECT_URL is required for migrate commands. For `prisma generate`
    // (which doesn't connect to the DB), an empty string is fine.
    url: process.env.DIRECT_URL ?? "",
  },
});

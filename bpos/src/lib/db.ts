import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma";

/**
 * Prisma v7 client singleton with @prisma/adapter-pg driver adapter.
 * Uses globalThis to survive hot-module replacement in development.
 *
 * IMPORTANT: PrismaPg ignores @@schema() annotations at runtime
 * (prisma/prisma#28611). We must set search_path=pmt on the pg Pool
 * so all queries target the "pmt" schema.
 */

const PMT_SCHEMA = "pmt";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  const pool = new Pool({
    connectionString,
    options: `-c search_path="${PMT_SCHEMA}"`,
  });
  const adapter = new PrismaPg(pool, { schema: PMT_SCHEMA });

  return new PrismaClient({ adapter });
}

export const db: PrismaClient =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

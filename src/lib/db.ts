import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

/**
 * Local development and self-hosting use DATABASE_URL as-is.
 *
 * A temporary Vercel deployment has no Postgres and a read-only filesystem.
 * For that case only, the seeded SQLite snapshot is copied to /tmp. State is
 * per-instance and resets on a cold start, which is fine for a review demo.
 * Any Postgres URL always wins.
 */
export function usesEphemeralSqlite() {
  const configured = process.env.DATABASE_URL?.trim() ?? "";
  return Boolean(process.env.VERCEL) && !configured.startsWith("postgres");
}

function resolveDatabaseUrl() {
  if (!usesEphemeralSqlite()) return process.env.DATABASE_URL;

  const target = "/tmp/coldstart.db";
  if (!existsSync(target)) {
    const source = join(process.cwd(), "prisma", "demo.db");
    if (existsSync(source)) copyFileSync(source, target);
  }
  return existsSync(target) ? `file:${target}` : process.env.DATABASE_URL;
}

const databaseUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(databaseUrl ? { datasourceUrl: databaseUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

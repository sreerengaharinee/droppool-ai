import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

// DATABASE_URL is the normal source. The Vercel Neon integration can instead provide prefixed
// variables (e.g. SREE_DATABASE_URL), so fall back to those when DATABASE_URL is not set.
function databaseUrl(): string | undefined {
  const e = process.env;
  const url = e.DATABASE_URL || e.SREE_DATABASE_URL || e.SREE_POSTGRES_PRISMA_URL || e.SREE_POSTGRES_URL;
  if (!url) return undefined;
  // Neon's pooled (PgBouncer) endpoint needs this flag for Prisma's prepared statements.
  if (/-pooler\./.test(url) && !/pgbouncer=/.test(url)) return url + (url.includes("?") ? "&" : "?") + "pgbouncer=true";
  return url;
}

const url = databaseUrl();

export const prisma: PrismaClient = g.prisma ?? new PrismaClient(url ? { datasourceUrl: url } : undefined);

if (process.env.NODE_ENV !== "production") g.prisma = prisma;

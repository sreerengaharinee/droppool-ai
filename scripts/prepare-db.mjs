// Runs before `next build`. On a Vercel production build, creates/updates the tables in the
// connected Postgres (Neon) so the app works on first deploy. Locally and on previews it does nothing.
import { spawnSync } from "node:child_process";

const e = process.env;
if (e.VERCEL_ENV !== "production") {
  console.log("[prepare-db] not a Vercel production build - skipping schema push");
  process.exit(0);
}
// Prefer a direct (unpooled) connection for schema changes. The Neon integration prefixes its vars.
const url =
  e.DATABASE_URL_UNPOOLED || e.SREE_DATABASE_URL_UNPOOLED || e.SREE_POSTGRES_URL_NON_POOLING ||
  e.DATABASE_URL || e.SREE_DATABASE_URL || e.SREE_POSTGRES_URL;
if (!url) {
  console.error("[prepare-db] no database URL found in the environment (DATABASE_URL or the Neon SREE_* vars)");
  process.exit(1);
}
console.log("[prepare-db] pushing Prisma schema to the production database...");
const r = spawnSync("npx", ["prisma", "db", "push", "--skip-generate"], {
  stdio: "inherit",
  env: { ...e, DATABASE_URL: url },
});
process.exit(r.status ?? 1);

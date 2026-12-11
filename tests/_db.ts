// Test helper: run against a throwaway Postgres SCHEMA (never your dev data) and create the tables in it.
// Needs a Postgres server; set TEST_DATABASE_URL to override the default local one.
// Import this BEFORE anything that imports src/lib/db.
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const base = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/droppool_test";
export const TEST_SCHEMA = `test_${randomBytes(4).toString("hex")}`;
const url = new URL(base);
url.searchParams.set("schema", TEST_SCHEMA);

process.env.DATABASE_URL = url.toString();
process.env.SESSION_SECRET = "test-secret";

execSync("npx prisma db push --skip-generate", { stdio: "pipe", env: process.env });

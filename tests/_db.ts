// Test helper: point Prisma at a throwaway SQLite file (never your dev.db) and create the schema in it.
// Import this BEFORE anything that imports src/lib/db.
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "droppool-test-"));
process.env.DATABASE_URL = `file:${join(dir, "test.db")}`;
process.env.SESSION_SECRET = "test-secret";

execSync("npx prisma db push --skip-generate", {
  stdio: "pipe",
  env: process.env,
});

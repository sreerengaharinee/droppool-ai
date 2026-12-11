import { PrismaClient } from "@prisma/client";
import { seedDemo } from "../src/lib/seed-data";

const prisma = new PrismaClient();

// Safety: seeding wipes every table, so never run it over a database that already has data
// unless you say so explicitly (`DROPPOOL_RESEED=1 npm run setup`). `npm run db:reset` starts from an empty schema.
async function main() {
  if (process.env.DROPPOOL_RESEED !== "1" && (await prisma.pool.count()) > 0) {
    console.log("⏭  Database already has data — skipping seed. Run `DROPPOOL_RESEED=1 npm run setup` to wipe and re-seed.");
    return;
  }
  return seedDemo(prisma);
}

main()
  .then((r) => {
    if (r) console.log(`🌱 Seeded ${r.users} students, ${r.pools} live campus pools (${r.students} students in them) and ${r.history} past orders.`);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

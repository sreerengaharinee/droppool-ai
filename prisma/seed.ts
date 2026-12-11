import { PrismaClient } from "@prisma/client";
import { seedDemo } from "../src/lib/seed-data";

const prisma = new PrismaClient();

seedDemo(prisma)
  .then(({ pools, students, users, history }) =>
    console.log(`🌱 Seeded ${users} students, ${pools} live campus pools (${students} students in them) and ${history} past orders.`),
  )
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

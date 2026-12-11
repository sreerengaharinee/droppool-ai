import { PrismaClient } from "@prisma/client";
import { seedDemo } from "../src/lib/seed-data";

const prisma = new PrismaClient();

seedDemo(prisma)
  .then(({ pools, students }) => console.log(`🌱 Seeded ${pools} live campus pools with ${students} students already in.`))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

import type { PrismaClient } from "@prisma/client";
import { CATALOG } from "./catalog";

const MIN = 60_000;

interface SeedPool {
  key: string;
  code: string;
  spot: string;
  minutesLeft: number; // time left on the 30-minute join window
  members: { name: string; item: string; tip: number }[];
}

export const SEED_POOLS: SeedPool[] = [
  {
    key: "xian",
    code: "XIAN7K",
    spot: "Main Library Steps",
    minutesLeft: 28,
    members: [
      { name: "Maya", item: "Spicy Cumin Lamb Hand-Ripped Noodles", tip: 150 },
      { name: "Jordan", item: "Spicy & Tingly Beef Noodles", tip: 200 },
      { name: "Priya", item: "Liang Pi Cold-Skin Noodles", tip: 100 },
      { name: "Devon", item: "Spicy Cumin Lamb Hand-Ripped Noodles", tip: 150 },
    ],
  },
  {
    key: "halal",
    code: "HALAL3",
    spot: "Student Center Plaza",
    minutesLeft: 24,
    members: [
      { name: "Sofia", item: "Chicken Over Rice Platter", tip: 200 },
      { name: "Marcus", item: "Combo Over Rice Platter", tip: 150 },
      { name: "Aiko", item: "Falafel Over Rice Platter", tip: 150 },
      { name: "Theo", item: "Gyro Over Rice Platter", tip: 100 },
      { name: "Zara", item: "Chicken Pita Sandwich", tip: 150 },
    ],
  },
  {
    key: "joes",
    code: "JOES9P",
    spot: "Founders Hall Lobby",
    minutesLeft: 19,
    members: [
      { name: "Luis", item: "Two-Slice Combo + Soda", tip: 150 },
      { name: "Nina", item: "Fresh Mozzarella Slice", tip: 200 },
      { name: "Omar", item: "Pepperoni Slice", tip: 100 },
    ],
  },
  {
    key: "thai",
    code: "THAI5V",
    spot: "West Dorm Gate",
    minutesLeft: 15,
    members: [
      { name: "Hannah", item: "Spicy Drunken Noodles (Pad Kee Mao)", tip: 200 },
      { name: "Kenji", item: "Chicken Pad Thai", tip: 150 },
      { name: "Elena", item: "Tom Yum Soup", tip: 150 },
      { name: "Ravi", item: "Green Curry with Jasmine Rice", tip: 100 },
    ],
  },
  {
    key: "sweetgreen",
    code: "GREEN8",
    spot: "Main Library Steps",
    minutesLeft: 11,
    members: [
      { name: "Chloe", item: "Harvest Bowl", tip: 150 },
      { name: "Isaiah", item: "Kale Caesar", tip: 100 },
      { name: "Mei", item: "Shroomami", tip: 200 },
      { name: "Tariq", item: "Crispy Rice Bowl", tip: 150 },
    ],
  },
];

/** Target "earlier today" campus totals shown in the header pill right after seeding. */
const TARGET_SAVED_CENTS = 41200;
const TARGET_TIP_CENTS = 11800;

/** Wipes the database and recreates the 5 live demo pools. Safe to run repeatedly. */
export async function seedDemo(prisma: PrismaClient): Promise<{ pools: number; students: number }> {
  await prisma.member.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.pool.deleteMany();

  let students = 0;
  let liveSaved = 0;
  let liveTips = 0;

  for (const sp of SEED_POOLS) {
    const cat = CATALOG.find((c) => c.key === sp.key)!;
    const deadline = new Date(Date.now() + sp.minutesLeft * MIN);
    const pool = await prisma.pool.create({
      data: {
        code: sp.code,
        restaurant: cat.restaurant,
        cuisine: cat.cuisine,
        emoji: cat.emoji,
        accent: cat.accent,
        blurb: cat.blurb,
        pickupSpot: sp.spot,
        ...cat.fees,
        createdAt: new Date(deadline.getTime() - 30 * MIN),
        joinDeadline: deadline,
        menu: {
          create: cat.menu.map((i) => ({
            name: i.name,
            description: i.description,
            priceCents: i.priceCents,
            spice: i.spice,
            tags: i.tags.join(","),
          })),
        },
      },
      include: { menu: true },
    });

    const n = sp.members.length;
    sp.members.forEach((m, idx) => {
      const item = pool.menu.find((i) => i.name === m.item);
      if (!item) throw new Error(`Seed item not found: ${m.item}`);
      students++;
      liveTips += m.tip;
      const solo =
        cat.fees.soloDeliveryFee +
        Math.round((item.priceCents * cat.fees.soloServiceRateBp) / 10000) +
        (item.priceCents < cat.fees.smallOrderThreshold ? cat.fees.soloSmallOrderFee : 0);
      const share = Math.floor(cat.fees.groupDeliveryFee / n) + (idx < cat.fees.groupDeliveryFee % n ? 1 : 0);
      const pooled = share + Math.round((item.priceCents * cat.fees.pooledServiceRateBp) / 10000);
      liveSaved += Math.max(0, solo - pooled);
    });

    for (const [idx, m] of sp.members.entries()) {
      const item = pool.menu.find((i) => i.name === m.item)!;
      await prisma.member.create({
        data: {
          poolId: pool.id,
          menuItemId: item.id,
          name: m.name,
          nameKey: m.name.toLowerCase(),
          tipCents: m.tip,
          joinedAt: new Date(deadline.getTime() - 30 * MIN + (idx + 1) * 2 * MIN),
        },
      });
    }
  }

  await prisma.campusStat.upsert({
    where: { id: 1 },
    create: { id: 1, baseSavedCents: Math.max(0, TARGET_SAVED_CENTS - liveSaved), baseTipCents: Math.max(0, TARGET_TIP_CENTS - liveTips) },
    update: { baseSavedCents: Math.max(0, TARGET_SAVED_CENTS - liveSaved), baseTipCents: Math.max(0, TARGET_TIP_CENTS - liveTips) },
  });

  return { pools: SEED_POOLS.length, students };
}

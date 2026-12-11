import type { PrismaClient } from "@prisma/client";
import { CATALOG } from "./catalog";
import { DEMO_USERS, handleFor } from "./demo-users";
import { tipFor } from "./pricing";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Tip percentages cycle through realistic values (most people tip ~15%; a few skip it). */
const TIP_CYCLE = [15, 15, 20, 10, 15, 0, 20, 15, 10, 15];

interface LivePool {
  key: string;
  code: string;
  spot: string;
  status?: "OPEN" | "DELIVERING";
  minutesLeft: number; // OPEN: time left on the join window. DELIVERING: time left until arrival.
  picks: number[]; // menu item index per student (also sets how many students are in)
}

interface HistoryPool {
  key: string;
  code: string;
  spot: string;
  daysAgo: number;
  hourOffset: number;
  you: number | null; // menu index "you" ordered, or null if you weren't in this one
  picks: number[]; // everyone else
}

const SPOTS = ["Main Library Steps", "Founders Hall Lobby", "Student Center Plaza", "West Dorm Gate"] as const;
const [LIB, FOUNDERS, PLAZA, WEST] = SPOTS;

/** 12 open pools + 2 out for delivery, spread across all four pickup pins. */
export const LIVE_POOLS: LivePool[] = [
  { key: "xian", code: "XIAN7K", spot: LIB, minutesLeft: 28, picks: [0, 1, 2, 0, 3] },
  { key: "halal", code: "HALAL3", spot: PLAZA, minutesLeft: 26, picks: [0, 1, 3, 2, 4, 0] },
  { key: "smash", code: "SMASH4", spot: WEST, minutesLeft: 24, picks: [0, 1, 0, 2, 4, 0] },
  { key: "joes", code: "JOES9P", spot: FOUNDERS, minutesLeft: 21, picks: [4, 2, 1, 0] },
  { key: "curryleaf", code: "CURRY6", spot: LIB, minutesLeft: 19, picks: [0, 1, 3, 1, 2] },
  { key: "thai", code: "THAI5V", spot: WEST, minutesLeft: 17, picks: [1, 0, 3, 2] },
  { key: "tacos", code: "TACOS2", spot: PLAZA, minutesLeft: 15, picks: [0, 1, 2, 3, 0] },
  { key: "olivefig", code: "OLIVE8", spot: FOUNDERS, minutesLeft: 13, picks: [0, 2, 1, 4] },
  { key: "sweetgreen", code: "GREEN8", spot: LIB, minutesLeft: 11, picks: [0, 1, 3] },
  { key: "bonchon", code: "BONCH5", spot: PLAZA, minutesLeft: 9, picks: [0, 1, 2, 0] },
  { key: "sushi", code: "SUSHI7", spot: WEST, minutesLeft: 7, picks: [0, 2, 1] },
  { key: "saigon", code: "SAIGO3", spot: FOUNDERS, minutesLeft: 5, picks: [0, 2] },
  // Already dispatched: students can still watch the rider and show their pickup pass.
  { key: "xian", code: "XIAN2M", spot: FOUNDERS, status: "DELIVERING", minutesLeft: 14, picks: [1, 0, 2, 0] },
  { key: "halal", code: "HALAL9", spot: LIB, status: "DELIVERING", minutesLeft: 8, picks: [2, 0, 1] },
];

/** Past pools (dissolved). They give "you" and the campus a real order history and savings. */
export const HISTORY_POOLS: HistoryPool[] = [
  { key: "xian", code: "HXIAN1", spot: LIB, daysAgo: 1, hourOffset: 1, you: 0, picks: [1, 2, 0] },
  { key: "joes", code: "HJOES1", spot: FOUNDERS, daysAgo: 1, hourOffset: 9, you: 4, picks: [2, 1] },
  { key: "olivefig", code: "HOLIV1", spot: PLAZA, daysAgo: 2, hourOffset: 3, you: 2, picks: [0, 4] },
  { key: "thai", code: "HTHAI1", spot: WEST, daysAgo: 2, hourOffset: 12, you: 1, picks: [0, 3, 2, 1] },
  { key: "sweetgreen", code: "HGREE1", spot: LIB, daysAgo: 3, hourOffset: 2, you: 3, picks: [0, 1, 2] },
  { key: "halal", code: "HHALA1", spot: PLAZA, daysAgo: 3, hourOffset: 10, you: 0, picks: [1, 2, 3, 0, 4] },
  { key: "curryleaf", code: "HCURR1", spot: WEST, daysAgo: 4, hourOffset: 4, you: 1, picks: [0, 3, 2] },
  { key: "tacos", code: "HTACO1", spot: PLAZA, daysAgo: 5, hourOffset: 6, you: 1, picks: [0, 2, 3, 0] },
  { key: "smash", code: "HSMAS1", spot: FOUNDERS, daysAgo: 5, hourOffset: 14, you: null, picks: [0, 1, 2, 0, 4] },
  { key: "sushi", code: "HSUSH1", spot: WEST, daysAgo: 6, hourOffset: 5, you: 2, picks: [0, 1, 4] },
  { key: "bonchon", code: "HBONC1", spot: LIB, daysAgo: 6, hourOffset: 11, you: null, picks: [0, 1, 2] },
];

function pickItem<T extends { name: string }>(menu: T[], idx: number, key: string): T {
  const item = menu[idx];
  if (!item) throw new Error(`Seed pick ${idx} is out of range for ${key} (menu has ${menu.length} items)`);
  return item;
}

/** Wipes the database and recreates demo students, 14 live pools and a week of order history. Safe to re-run. */
export async function seedDemo(prisma: PrismaClient): Promise<{ pools: number; students: number; users: number; history: number }> {
  await prisma.member.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.pool.deleteMany();
  await prisma.user.deleteMany();

  // Students
  const users = [];
  for (const u of DEMO_USERS) {
    users.push(
      await prisma.user.create({
        data: { handle: handleFor(u.name), name: u.name, nameKey: u.name.toLowerCase(), major: u.major, year: u.year, residence: u.residence },
      }),
    );
  }
  const me = users[0];
  const others = users.slice(1);

  let tipCursor = 0;
  const nextTip = () => TIP_CYCLE[tipCursor++ % TIP_CYCLE.length];

  const createPool = async (opts: {
    key: string;
    code: string;
    spot: string;
    createdAt: Date;
    status: "OPEN" | "DELIVERING" | "DISSOLVED";
    deadline: Date;
    eta?: Date;
    dissolvedAt?: Date;
    pickupCode?: string;
    members: { userId: string; name: string; itemIdx: number }[];
  }) => {
    const cat = CATALOG.find((c) => c.key === opts.key);
    if (!cat) throw new Error(`Unknown catalog key in seed: ${opts.key}`);
    const pool = await prisma.pool.create({
      data: {
        code: opts.code,
        restaurant: cat.restaurant,
        cuisine: cat.cuisine,
        emoji: cat.emoji,
        accent: cat.accent,
        blurb: cat.blurb,
        pickupSpot: opts.spot,
        status: opts.status,
        ...cat.fees,
        createdAt: opts.createdAt,
        joinDeadline: opts.deadline,
        deliveryStartedAt: opts.status === "OPEN" ? null : opts.deadline,
        deliveryEta: opts.eta ?? null,
        pickupCode: opts.status === "DELIVERING" || opts.status === "DISSOLVED" ? opts.pickupCode ?? null : null,
        dissolvedAt: opts.dissolvedAt ?? null,
        menu: {
          create: cat.menu.map((i) => ({ name: i.name, description: i.description, priceCents: i.priceCents, spice: i.spice, tags: i.tags.join(",") })),
        },
      },
      include: { menu: true },
    });
    const menuByName = new Map(pool.menu.map((m) => [m.name, m]));
    for (const [idx, m] of opts.members.entries()) {
      const catItem = pickItem(cat.menu, m.itemIdx, opts.key);
      const item = menuByName.get(catItem.name)!;
      await prisma.member.create({
        data: {
          poolId: pool.id,
          menuItemId: item.id,
          userId: m.userId,
          name: m.name,
          nameKey: m.name.toLowerCase(),
          tipCents: tipFor(item.priceCents, nextTip()),
          joinedAt: new Date(opts.createdAt.getTime() + (idx + 1) * 2 * MIN),
        },
      });
    }
  };

  const now = Date.now();
  let cursor = 0;
  const take = (n: number) => {
    const picked = Array.from({ length: n }, (_, i) => others[(cursor + i) % others.length]);
    cursor += n;
    return picked;
  };

  // Live pools (nobody reuses a student; "you" is deliberately NOT in any live pool so you can join one).
  let students = 0;
  for (const lp of LIVE_POOLS) {
    const crew = take(lp.picks.length);
    students += crew.length;
    const status = lp.status ?? "OPEN";
    if (status === "OPEN") {
      const deadline = new Date(now + lp.minutesLeft * MIN);
      await createPool({
        key: lp.key, code: lp.code, spot: lp.spot, status, deadline,
        createdAt: new Date(deadline.getTime() - 30 * MIN),
        members: crew.map((u, i) => ({ userId: u.id, name: u.name, itemIdx: lp.picks[i] })),
      });
    } else {
      const eta = new Date(now + lp.minutesLeft * MIN);
      const startedAt = new Date(eta.getTime() - 30 * MIN);
      await createPool({
        key: lp.key, code: lp.code, spot: lp.spot, status, deadline: startedAt, eta,
        createdAt: new Date(startedAt.getTime() - 30 * MIN),
        pickupCode: String(2000 + ((lp.code.charCodeAt(0) * 37) % 7000)),
        members: crew.map((u, i) => ({ userId: u.id, name: u.name, itemIdx: lp.picks[i] })),
      });
    }
  }

  // A week of history so profiles, lifetime savings and campus stats are real numbers.
  let historyOrders = 0;
  for (const hp of HISTORY_POOLS) {
    const crew = take(hp.picks.length);
    const members = crew.map((u, i) => ({ userId: u.id, name: u.name, itemIdx: hp.picks[i] }));
    if (hp.you !== null) members.unshift({ userId: me.id, name: me.name, itemIdx: hp.you });
    historyOrders += members.length;
    const createdAt = new Date(now - hp.daysAgo * DAY - hp.hourOffset * HOUR);
    const deadline = new Date(createdAt.getTime() + 30 * MIN);
    const eta = new Date(deadline.getTime() + 30 * MIN);
    await createPool({
      key: hp.key, code: hp.code, spot: hp.spot, status: "DISSOLVED", createdAt, deadline, eta,
      dissolvedAt: new Date(eta.getTime() + 8 * MIN),
      pickupCode: String(1000 + ((hp.code.charCodeAt(1) * 53) % 9000)),
      members,
    });
  }

  return { pools: LIVE_POOLS.length, students, users: users.length, history: historyOrders };
}

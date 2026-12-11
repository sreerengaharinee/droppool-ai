import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { ApiError } from "./errors";
import { CATALOG, PICKUP_SPOTS, findCatalog } from "./catalog";
import {
  CAMPUS_TAX_BP,
  DEFAULT_TIP_PCT,
  DELIVERY_WINDOW_MIN,
  JOIN_WINDOW_MIN,
  MAX_TIP_CENTS,
  estimateJoin,
  pooledFeeFor,
  savingsBetween,
  soloFees,
  splitCents,
  tipFor,
  type FeeConfig,
} from "./pricing";
import type { CampusStats, CartLine, MemberDTO, PoolState, PoolStatus, PoolTotals } from "./types";

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
/** An arrived-but-never-collected pool auto-dissolves this long after its ETA. */
const AUTO_DISSOLVE_AFTER_ETA_MIN = 20;
/** Campus stats cover this many days of orders. */
export const STATS_WINDOW_DAYS = 7;

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export type PoolFull = Prisma.PoolGetPayload<{ include: { menu: true; members: { include: { menuItem: true } } } }>;
export const FULL = { menu: true, members: { include: { menuItem: true }, orderBy: { joinedAt: "asc" } } } as const;

export const randomCode = (): string =>
  Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join("");

async function uniquePickupCode(): Promise<string> {
  const active = await prisma.pool.findMany({ where: { status: "DELIVERING" }, select: { pickupCode: true } });
  const taken = new Set(active.map((p) => p.pickupCode));
  for (let i = 0; i < 50; i++) {
    const c = String(1000 + Math.floor(Math.random() * 9000));
    if (!taken.has(c)) return c;
  }
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function feeConfig(p: PoolFull): FeeConfig {
  return {
    soloDeliveryFee: p.soloDeliveryFee,
    soloServiceRateBp: p.soloServiceRateBp,
    soloSmallOrderFee: p.soloSmallOrderFee,
    smallOrderThreshold: p.smallOrderThreshold,
    groupDeliveryFee: p.groupDeliveryFee,
    pooledServiceRateBp: p.pooledServiceRateBp,
    taxRateBp: p.taxRateBp,
    feesTaxable: p.feesTaxable,
  };
}

/* ------------------------------------------------------------------ */
/* Lifecycle: OPEN -> DELIVERING -> DISSOLVED (lazy, evaluated on read) */
/* ------------------------------------------------------------------ */

async function startDelivery(poolId: string, startedAt: Date) {
  const code = await uniquePickupCode();
  await prisma.pool.update({
    where: { id: poolId },
    data: {
      status: "DELIVERING",
      deliveryStartedAt: startedAt,
      deliveryEta: new Date(startedAt.getTime() + DELIVERY_WINDOW_MIN * MIN),
      pickupCode: code,
    },
  });
}

/** Moves pools through their lifecycle when their timers have run out. */
export async function syncLifecycle(): Promise<void> {
  const now = new Date();
  const due = await prisma.pool.findMany({
    where: { status: { in: ["OPEN", "DELIVERING"] } },
    select: { id: true, status: true, joinDeadline: true, deliveryEta: true, _count: { select: { members: true } } },
  });
  for (const p of due) {
    if (p.status === "OPEN" && p.joinDeadline <= now) {
      if (p._count.members === 0) {
        await prisma.pool.update({ where: { id: p.id }, data: { status: "DISSOLVED", dissolvedAt: now } });
      } else {
        await startDelivery(p.id, p.joinDeadline);
      }
    } else if (p.status === "DELIVERING" && p.deliveryEta && now.getTime() >= p.deliveryEta.getTime() + AUTO_DISSOLVE_AFTER_ETA_MIN * MIN) {
      await prisma.pool.update({ where: { id: p.id }, data: { status: "DISSOLVED", dissolvedAt: now } });
    }
  }
}

/* ------------------------------------------------------------------ */
/* Serialisation                                                       */
/* ------------------------------------------------------------------ */

export function buildMembers(p: PoolFull): MemberDTO[] {
  const cfg = feeConfig(p);
  const n = p.members.length;
  const shares = splitCents(cfg.groupDeliveryFee, n);
  return p.members.map((m, i) => {
    const food = m.menuItem.priceCents;
    const solo = soloFees(cfg, food);
    const pooled = pooledFeeFor(cfg, food, shares[i]);
    const saved = savingsBetween(solo, pooled);
    return {
      id: m.id,
      userId: m.userId,
      name: m.name,
      itemId: m.menuItemId,
      itemName: m.menuItem.name,
      itemCents: food,
      foodTaxCents: pooled.foodTax,
      feesCents: pooled.fees,
      feeTaxCents: pooled.feeTax,
      tipCents: m.tipCents,
      viaAgent: m.viaAgent,
      joinedAt: m.joinedAt.toISOString(),
      soloFeesCents: solo.fees,
      soloFeeTaxCents: solo.feeTax,
      feeSavedCents: saved.fees,
      taxSavedCents: saved.tax,
      savedCents: saved.extras,
      totalCents: pooled.total + m.tipCents,
    };
  });
}

export function toState(p: PoolFull, now = new Date()): PoolState {
  const cfg = feeConfig(p);
  const members = buildMembers(p);
  const hint = PICKUP_SPOTS.find((s) => s.name === p.pickupSpot)?.hint ?? "";

  const cartMap = new Map<string, CartLine>();
  for (const m of members) {
    const line = cartMap.get(m.itemId) ?? { itemId: m.itemId, name: m.itemName, qty: 0, unitCents: m.itemCents, lineCents: 0, who: [] };
    line.qty += 1;
    line.lineCents += m.itemCents;
    line.who.push(m.name);
    cartMap.set(m.itemId, line);
  }

  const sum = (f: (m: MemberDTO) => number) => members.reduce((s, m) => s + f(m), 0);
  const subtotal = sum((m) => m.itemCents);
  const pooledFees = sum((m) => m.feesCents);
  const groupFee = members.length ? cfg.groupDeliveryFee : 0;
  const totals: PoolTotals = {
    subtotalCents: subtotal,
    groupDeliveryFeeCents: groupFee,
    serviceFeesCents: pooledFees - groupFee,
    pooledFeesCents: pooledFees,
    soloFeesCents: sum((m) => m.soloFeesCents),
    foodTaxCents: sum((m) => m.foodTaxCents),
    feeTaxCents: sum((m) => m.feeTaxCents),
    soloFeeTaxCents: sum((m) => m.soloFeeTaxCents),
    feeSavedCents: sum((m) => m.feeSavedCents),
    taxSavedCents: sum((m) => m.taxSavedCents),
    savedCents: sum((m) => m.savedCents),
    riderTipCents: sum((m) => m.tipCents),
    grandTotalCents: sum((m) => m.totalCents),
  };

  // What would a NEW joiner pay? Use the group's average dish (or the menu's average) as the basis.
  const basis = members.length
    ? Math.round(subtotal / members.length)
    : Math.round(p.menu.reduce((s, i) => s + i.priceCents, 0) / Math.max(1, p.menu.length));
  const est = estimateJoin(cfg, basis, members.length);

  let secondsLeft = 0;
  if (p.status === "OPEN") secondsLeft = Math.max(0, Math.round((p.joinDeadline.getTime() - now.getTime()) / 1000));
  else if (p.status === "DELIVERING" && p.deliveryEta) secondsLeft = Math.max(0, Math.round((p.deliveryEta.getTime() - now.getTime()) / 1000));

  return {
    id: p.id,
    code: p.code,
    restaurant: p.restaurant,
    cuisine: p.cuisine,
    emoji: p.emoji,
    accent: p.accent,
    blurb: p.blurb,
    pickupSpot: p.pickupSpot,
    pickupHint: hint,
    status: p.status as PoolStatus,
    maxMembers: p.maxMembers,
    memberCount: members.length,
    createdAt: p.createdAt.toISOString(),
    joinDeadline: p.joinDeadline.toISOString(),
    deliveryStartedAt: p.deliveryStartedAt?.toISOString() ?? null,
    deliveryEta: p.deliveryEta?.toISOString() ?? null,
    pickupCode: p.status === "DELIVERING" ? p.pickupCode : null,
    dissolvedAt: p.dissolvedAt?.toISOString() ?? null,
    serverNow: now.toISOString(),
    secondsLeft,
    fees: cfg,
    menu: p.menu
      .slice()
      .sort((a, b) => a.priceCents - b.priceCents || a.name.localeCompare(b.name))
      .map((i) => ({ id: i.id, name: i.name, description: i.description, priceCents: i.priceCents, spice: i.spice, tags: i.tags ? i.tags.split(",") : [] })),
    members,
    cart: [...cartMap.values()],
    totals,
    estimate: {
      basisItemCents: basis,
      yourFeesCents: est.pooled.extras,
      soloFeesCents: est.solo.extras,
      taxSavedCents: est.saved.tax,
      savedCents: est.saved.extras,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

export async function findPool(idOrCode: string): Promise<PoolFull> {
  const key = idOrCode.trim();
  const pool = await prisma.pool.findFirst({
    where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
    include: FULL,
  });
  if (!pool) throw new ApiError(404, "POOL_NOT_FOUND", "We couldn't find that pool. Check the room code and try again.");
  return pool;
}

export async function listActivePools(filter: { pickupSpot?: string | null; cuisine?: string | null } = {}): Promise<PoolState[]> {
  await syncLifecycle();
  const where: Prisma.PoolWhereInput = { status: { in: ["OPEN", "DELIVERING"] } };
  if (filter.pickupSpot && filter.pickupSpot !== "all") where.pickupSpot = filter.pickupSpot;
  if (filter.cuisine && filter.cuisine !== "all") where.cuisine = filter.cuisine;
  const pools = await prisma.pool.findMany({ where, include: FULL, orderBy: { joinDeadline: "asc" } });
  const now = new Date();
  // OPEN pools first (soonest to close first), then DELIVERING.
  return pools
    .map((p) => toState(p, now))
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "OPEN" ? -1 : 1));
}

export async function getPoolState(idOrCode: string): Promise<PoolState> {
  await syncLifecycle();
  return toState(await findPool(idOrCode));
}

/** Campus-wide totals over the last STATS_WINDOW_DAYS days, computed from real orders. */
export async function getStats(): Promise<CampusStats> {
  await syncLifecycle();
  const since = new Date(Date.now() - STATS_WINDOW_DAYS * DAY);
  const pools = await prisma.pool.findMany({ where: { createdAt: { gte: since } }, include: FULL });
  const stats: CampusStats = {
    windowDays: STATS_WINDOW_DAYS,
    savedCents: 0,
    taxSavedCents: 0,
    feeSavedCents: 0,
    orders: 0,
    activePools: 0,
    studentsInPools: 0,
    poolsDissolved: 0,
  };
  for (const p of pools) {
    const s = toState(p);
    stats.savedCents += s.totals.savedCents;
    stats.taxSavedCents += s.totals.taxSavedCents;
    stats.feeSavedCents += s.totals.feeSavedCents;
    stats.orders += s.memberCount;
    if (p.status === "DISSOLVED") stats.poolsDissolved++;
    else {
      stats.activePools++;
      stats.studentsInPools += s.memberCount;
    }
  }
  return stats;
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

export interface CreatePoolInput {
  restaurantKey?: string;
  restaurant?: string;
  cuisine?: string;
  menu?: { name: string; priceCents?: number; price?: number; description?: string }[];
  pickupSpot: string;
  hostName?: string;
}

export async function createPool(input: CreatePoolInput): Promise<PoolState> {
  const spot = PICKUP_SPOTS.find((s) => s.name.toLowerCase() === String(input.pickupSpot ?? "").trim().toLowerCase());
  if (!spot) {
    throw new ApiError(400, "BAD_PICKUP_SPOT", `pickupSpot must be one of: ${PICKUP_SPOTS.map((s) => s.name).join(", ")}`);
  }

  let data: Omit<Prisma.PoolCreateInput, "code" | "joinDeadline" | "pickupSpot" | "menu">;
  let menu: Prisma.MenuItemCreateWithoutPoolInput[];

  const cat = input.restaurantKey ? findCatalog(input.restaurantKey) : input.restaurant ? findCatalog(input.restaurant) : undefined;
  if (cat) {
    data = { restaurant: cat.restaurant, cuisine: cat.cuisine, emoji: cat.emoji, accent: cat.accent, blurb: cat.blurb, ...cat.fees };
    menu = cat.menu.map((i) => ({ name: i.name, description: i.description, priceCents: i.priceCents, spice: i.spice, tags: i.tags.join(",") }));
  } else if (input.restaurant && Array.isArray(input.menu) && input.menu.length > 0) {
    const name = String(input.restaurant).trim().slice(0, 60);
    if (!name) throw new ApiError(400, "BAD_RESTAURANT", "restaurant name is required");
    menu = input.menu.slice(0, 20).map((i) => {
      const cents = Number.isFinite(i.priceCents) ? Math.round(i.priceCents as number) : Math.round(Number(i.price) * 100);
      if (!i.name || !Number.isFinite(cents) || cents < 100 || cents > 10000) {
        throw new ApiError(400, "BAD_MENU", "each menu item needs a name and a price between $1 and $100");
      }
      return { name: String(i.name).slice(0, 80), description: String(i.description ?? "").slice(0, 160), priceCents: cents, spice: 0, tags: "" };
    });
    data = {
      restaurant: name,
      cuisine: String(input.cuisine || "Other").slice(0, 24),
      emoji: "🍽️",
      accent: "#7c5cff",
      blurb: "A custom pool started by a student.",
      soloDeliveryFee: 399,
      soloServiceRateBp: 1500,
      soloSmallOrderFee: 250,
      smallOrderThreshold: 1800,
      groupDeliveryFee: 449,
      pooledServiceRateBp: 300,
      taxRateBp: CAMPUS_TAX_BP,
      feesTaxable: true,
    };
  } else {
    throw new ApiError(400, "BAD_RESTAURANT", `Pass restaurantKey (${CATALOG.map((c) => c.key).join(", ")}) or a custom restaurant + menu.`);
  }

  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      const created = await prisma.pool.create({
        data: {
          ...data,
          code: randomCode(),
          pickupSpot: spot.name,
          joinDeadline: new Date(Date.now() + JOIN_WINDOW_MIN * MIN),
          menu: { create: menu },
        },
        include: FULL,
      });
      return toState(created);
    } catch (e) {
      // Unique-code collision: retry with a new code.
      if (attempt === 9 || !(e instanceof Error) || !/Unique constraint/i.test(e.message)) throw e;
    }
  }
  throw new ApiError(500, "CODE_COLLISION", "Could not allocate a room code.");
}

export interface JoinInput {
  name?: string;
  userId?: string | null; // signed-in student: name comes from their account
  menuItemId?: string;
  itemName?: string;
  tipPercent?: number; // 0-30, percent of the food subtotal (default 15)
  tipCents?: number; // exact cents (0-$25); wins over tipPercent
  tip?: number; // legacy: dollars
  viaAgent?: boolean;
}

function resolveTip(input: JoinInput, itemCents: number): number {
  let cents: number;
  if (input.tipCents !== undefined && input.tipCents !== null) cents = Math.round(Number(input.tipCents));
  else if (input.tip !== undefined && input.tip !== null) cents = Math.round(Number(input.tip) * 100);
  else {
    const pct = input.tipPercent === undefined || input.tipPercent === null ? DEFAULT_TIP_PCT : Number(input.tipPercent);
    if (!Number.isFinite(pct) || pct < 0 || pct > 30) throw new ApiError(400, "BAD_TIP", "Tip must be between 0% and 30% of the food total.");
    cents = tipFor(itemCents, pct);
  }
  if (!Number.isFinite(cents) || cents < 0 || cents > MAX_TIP_CENTS) {
    throw new ApiError(400, "BAD_TIP", `Tip must be between $0 and $${MAX_TIP_CENTS / 100}.`);
  }
  return cents;
}

export async function joinPool(idOrCode: string, input: JoinInput): Promise<{ pool: PoolState; member: MemberDTO }> {
  await syncLifecycle();
  const pool = await findPool(idOrCode);

  if (pool.status !== "OPEN" || pool.joinDeadline.getTime() <= Date.now()) {
    throw new ApiError(409, "POOL_CLOSED", pool.status === "DISSOLVED" ? "This pool has already dissolved." : "The 30-minute join window has closed for this pool.");
  }

  let userId: string | null = null;
  let name: string;
  if (input.userId) {
    const user = await prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) throw new ApiError(401, "BAD_SESSION", "Your session is no longer valid. Sign in again.");
    userId = user.id;
    name = user.name;
  } else {
    name = String(input.name ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
    if (name.length < 2) throw new ApiError(400, "BAD_NAME", "Enter your name (at least 2 characters).");
  }
  const nameKey = name.toLowerCase();
  if (pool.members.some((m) => m.nameKey === nameKey || (userId && m.userId === userId))) {
    throw new ApiError(409, "NAME_TAKEN", userId ? "You're already in this pool." : `Someone named "${name}" is already in this pool. Use a different name.`);
  }

  const item =
    pool.menu.find((i) => i.id === input.menuItemId) ??
    (input.itemName ? pool.menu.find((i) => i.name.toLowerCase() === String(input.itemName).trim().toLowerCase()) : undefined);
  if (!item) throw new ApiError(400, "BAD_ITEM", "Pick a dish from this pool's menu (menuItemId or itemName).");

  const tipCents = resolveTip(input, item.priceCents);

  try {
    // Re-check capacity inside the transaction so two simultaneous joins can't overfill the pool.
    await prisma.$transaction(async (tx) => {
      const count = await tx.member.count({ where: { poolId: pool.id } });
      if (count >= pool.maxMembers) throw new ApiError(409, "POOL_FULL", "This pool is full — start a new one or join another.");
      await tx.member.create({
        data: { poolId: pool.id, menuItemId: item.id, userId, name, nameKey, tipCents, viaAgent: !!input.viaAgent },
      });
    });
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Error && /Unique constraint/i.test(e.message)) {
      throw new ApiError(409, "NAME_TAKEN", `Someone named "${name}" is already in this pool.`);
    }
    throw e;
  }

  const state = toState(await findPool(pool.id));
  const member = state.members.find((m) => m.name.toLowerCase() === nameKey)!;
  return { pool: state, member };
}

/** Give up a seat while the pool is still OPEN. Everyone else's fees are recalculated. */
export async function leavePool(idOrCode: string, who: { memberId?: string | null; userId?: string | null }): Promise<PoolState> {
  await syncLifecycle();
  const pool = await findPool(idOrCode);
  if (pool.status !== "OPEN") throw new ApiError(409, "POOL_LOCKED", "This pool has already closed — seats can't be released after dispatch.");
  const seat = pool.members.find((m) => (who.userId && m.userId === who.userId) || (who.memberId && m.id === who.memberId));
  if (!seat) throw new ApiError(404, "NOT_A_MEMBER", "You don't have a seat in this pool.");
  await prisma.member.delete({ where: { id: seat.id } });
  return toState(await findPool(pool.id));
}

export async function advancePool(idOrCode: string, to?: PoolStatus): Promise<PoolState> {
  await syncLifecycle();
  const pool = await findPool(idOrCode);
  const now = new Date();

  if (pool.status === "DISSOLVED") throw new ApiError(409, "ALREADY_DISSOLVED", "This pool has already dissolved.");
  const next: PoolStatus = pool.status === "OPEN" ? "DELIVERING" : "DISSOLVED";
  if (to && to !== next) throw new ApiError(409, "BAD_TRANSITION", `A ${pool.status} pool can only advance to ${next}.`);

  if (next === "DELIVERING") {
    if (pool.members.length === 0) throw new ApiError(409, "EMPTY_POOL", "Nobody has joined yet — add at least one student before dispatching.");
    await prisma.pool.update({ where: { id: pool.id }, data: { joinDeadline: pool.joinDeadline > now ? now : pool.joinDeadline } });
    await startDelivery(pool.id, now);
  } else {
    await prisma.pool.update({ where: { id: pool.id }, data: { status: "DISSOLVED", dissolvedAt: now } });
  }
  return toState(await findPool(pool.id));
}

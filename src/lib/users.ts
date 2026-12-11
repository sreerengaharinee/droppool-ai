import type { User } from "@prisma/client";
import { prisma } from "./db";
import { ApiError } from "./errors";
import { FULL, buildMembers, syncLifecycle } from "./pools";
import type { LifetimeStats, OrderHistoryItem, UserDTO, UserProfile } from "./types";

export const toUserDTO = (u: User): UserDTO => ({
  id: u.id,
  handle: u.handle,
  name: u.name,
  major: u.major,
  year: u.year,
  residence: u.residence,
});

export async function listUsers(): Promise<UserDTO[]> {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  return users.map(toUserDTO);
}

export async function findUser(idOrHandle: string): Promise<User> {
  const user = await prisma.user.findFirst({ where: { OR: [{ id: idOrHandle }, { handle: idOrHandle.toLowerCase() }] } });
  if (!user) throw new ApiError(404, "USER_NOT_FOUND", "No student with that id or handle.");
  return user;
}

/** Everything a student has ordered, newest first, with the tax and fees each order saved them. */
export async function getUserProfile(user: User): Promise<UserProfile> {
  await syncLifecycle();
  const seats = await prisma.member.findMany({
    where: { userId: user.id },
    include: { pool: { include: FULL } },
    orderBy: { joinedAt: "desc" },
  });

  const orders: OrderHistoryItem[] = [];
  const cuisines = new Map<string, number>();
  let activePoolId: string | null = null;

  for (const seat of seats) {
    const members = buildMembers(seat.pool);
    const m = members.find((x) => x.id === seat.id);
    if (!m) continue;
    if (seat.pool.status !== "DISSOLVED" && !activePoolId) activePoolId = seat.pool.id;
    cuisines.set(seat.pool.cuisine, (cuisines.get(seat.pool.cuisine) ?? 0) + 1);
    orders.push({
      memberId: m.id,
      poolId: seat.pool.id,
      code: seat.pool.code,
      restaurant: seat.pool.restaurant,
      emoji: seat.pool.emoji,
      accent: seat.pool.accent,
      pickupSpot: seat.pool.pickupSpot,
      status: seat.pool.status as OrderHistoryItem["status"],
      joinedAt: m.joinedAt,
      itemName: m.itemName,
      itemCents: m.itemCents,
      taxCents: m.foodTaxCents + m.feeTaxCents,
      feesCents: m.feesCents,
      tipCents: m.tipCents,
      totalCents: m.totalCents,
      feeSavedCents: m.feeSavedCents,
      taxSavedCents: m.taxSavedCents,
      savedCents: m.savedCents,
      poolSize: members.length,
    });
  }

  const lifetime: LifetimeStats = {
    orders: orders.length,
    spentCents: orders.reduce((s, o) => s + o.totalCents, 0),
    savedCents: orders.reduce((s, o) => s + o.savedCents, 0),
    taxSavedCents: orders.reduce((s, o) => s + o.taxSavedCents, 0),
    feeSavedCents: orders.reduce((s, o) => s + o.feeSavedCents, 0),
    favoriteCuisine: [...cuisines.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };

  return { user: toUserDTO(user), lifetime, orders, activePoolId };
}

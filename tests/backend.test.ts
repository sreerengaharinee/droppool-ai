import { TEST_SCHEMA } from "./_db";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { prisma } from "../src/lib/db";
import { ApiError } from "../src/lib/errors";
import { advancePool, createPool, getPoolState, getStats, joinPool, leavePool, listActivePools } from "../src/lib/pools";
import { seedDemo } from "../src/lib/seed-data";
import { SESSION_COOKIE, currentUser, sessionCookie } from "../src/lib/session";
import { findUser, getUserProfile, listUsers } from "../src/lib/users";

const rejects = async (p: Promise<unknown>, code: string) => {
  await assert.rejects(p, (e: unknown) => e instanceof ApiError && e.code === code, `expected ApiError ${code}`);
};

describe("backend", () => {
  let you: Awaited<ReturnType<typeof findUser>>;

  before(async () => {
    await seedDemo(prisma);
    you = await findUser("sreerenga.harinee");
  });
  after(async () => {
    await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${TEST_SCHEMA}" CASCADE`);
    await prisma.$disconnect();
  });

  it("seeds real-looking students and at least 10 live restaurant groups", async () => {
    const users = await listUsers();
    assert.ok(users.length >= 40);
    assert.ok(users.every((u) => u.name.includes(" ")), "every demo student has a first and last name");
    const pools = await listActivePools();
    const open = pools.filter((p) => p.status === "OPEN");
    assert.ok(open.length >= 10, `expected >= 10 open pools, got ${open.length}`);
    assert.ok(pools.some((p) => p.status === "DELIVERING"));
    assert.equal(new Set(pools.map((p) => p.code)).size, pools.length, "room codes are unique");
    assert.ok(new Set(pools.map((p) => p.restaurant)).size >= 10, "at least 10 different restaurants");
  });

  it("every live pool has tax configured and positive savings", async () => {
    for (const p of await listActivePools()) {
      assert.ok(p.fees.taxRateBp > 0, p.restaurant);
      assert.ok(p.totals.savedCents > 0, `${p.restaurant} should save money`);
      assert.equal(p.totals.feeSavedCents + p.totals.taxSavedCents, p.totals.savedCents);
      assert.ok(p.totals.taxSavedCents > 0);
    }
  });

  it("gives the demo student an order history with lifetime savings", async () => {
    const profile = await getUserProfile(you);
    assert.ok(profile.lifetime.orders >= 6);
    assert.ok(profile.lifetime.savedCents > 0);
    assert.ok(profile.lifetime.taxSavedCents > 0);
    assert.equal(profile.activePoolId, null, "the demo student starts with no live order");
    assert.ok(profile.orders.every((o) => o.status === "DISSOLVED"));
  });

  it("joins as a signed-in student with the default 15% tip, then rejects a duplicate seat", async () => {
    const pool = (await listActivePools()).find((p) => p.status === "OPEN" && p.memberCount < p.maxMembers)!;
    const item = pool.menu[0];
    const { member } = await joinPool(pool.id, { userId: you.id, menuItemId: item.id });
    assert.equal(member.name, you.name);
    assert.equal(member.userId, you.id);
    assert.equal(member.tipCents, Math.round(item.priceCents * 0.15));
    assert.equal(member.totalCents, item.priceCents + member.foodTaxCents + member.feesCents + member.feeTaxCents + member.tipCents);
    await rejects(joinPool(pool.id, { userId: you.id, menuItemId: item.id }), "NAME_TAKEN");

    const profile = await getUserProfile(you);
    assert.equal(profile.activePoolId, pool.id);
  });

  it("supports a zero tip and rejects absurd tips", async () => {
    const pool = (await listActivePools()).find((p) => p.status === "OPEN" && p.memberCount < p.maxMembers - 1 && !p.members.some((m) => m.userId === you.id))!;
    const item = pool.menu[0];
    const { member } = await joinPool(pool.id, { name: "Test Guest", menuItemId: item.id, tipPercent: 0 });
    assert.equal(member.tipCents, 0);
    await rejects(joinPool(pool.id, { name: "Tip Hacker", menuItemId: item.id, tipCents: 999999 }), "BAD_TIP");
    await rejects(joinPool(pool.id, { name: "Tip Hacker", menuItemId: item.id, tipPercent: -5 }), "BAD_TIP");
    await rejects(joinPool(pool.id, { name: "X", menuItemId: item.id }), "BAD_NAME");
  });

  it("recalculates everyone's fees when a student joins or leaves", async () => {
    const created = await createPool({ restaurantKey: "smash", pickupSpot: "Main Library Steps" });
    const item = created.menu[0];
    const a = await joinPool(created.id, { name: "Ada Lovelace", menuItemId: item.id });
    const b = await joinPool(created.id, { name: "Alan Turing", menuItemId: item.id });
    const afterTwo = await getPoolState(created.id);
    const aliceFees = afterTwo.members.find((m) => m.id === a.member.id)!.feesCents;
    assert.ok(aliceFees < a.member.feesCents, "first student's fees drop when the second joins");
    const left = await leavePool(created.id, { memberId: b.member.id });
    assert.equal(left.memberCount, 1);
    assert.equal(left.members[0].feesCents, a.member.feesCents);
  });

  it("refuses to overfill a pool", async () => {
    const created = await createPool({ restaurantKey: "joes", pickupSpot: "West Dorm Gate" });
    const item = created.menu[0];
    for (let i = 0; i < created.maxMembers; i++) await joinPool(created.id, { name: `Student Number${i}`, menuItemId: item.id });
    await rejects(joinPool(created.id, { name: "One Too Many", menuItemId: item.id }), "POOL_FULL");
  });

  it("walks a pool through OPEN -> DELIVERING -> DISSOLVED and locks seats after dispatch", async () => {
    const created = await createPool({ restaurantKey: "thai", pickupSpot: "Student Center Plaza" });
    await rejects(advancePool(created.id), "EMPTY_POOL");
    const { member } = await joinPool(created.id, { name: "Grace Hopper", menuItemId: created.menu[0].id });
    const delivering = await advancePool(created.id);
    assert.equal(delivering.status, "DELIVERING");
    assert.match(delivering.pickupCode ?? "", /^\d{4}$/);
    await rejects(leavePool(created.id, { memberId: member.id }), "POOL_LOCKED");
    await rejects(joinPool(created.id, { name: "Late Arrival", menuItemId: created.menu[0].id }), "POOL_CLOSED");
    assert.equal((await advancePool(created.id)).status, "DISSOLVED");
  });

  it("computes campus stats from real orders", async () => {
    const s = await getStats();
    assert.ok(s.savedCents > 0);
    assert.ok(s.taxSavedCents > 0 && s.taxSavedCents < s.savedCents);
    assert.equal(s.feeSavedCents + s.taxSavedCents, s.savedCents);
    assert.ok(s.poolsDissolved >= 10);
  });

  it("signs session cookies and rejects tampered ones", async () => {
    const cookie = sessionCookie(you.id).split(";")[0];
    const req = (c: string) => new Request("http://localhost/api/session", { headers: { cookie: c } });
    assert.equal((await currentUser(req(cookie)))?.id, you.id);
    assert.equal(await currentUser(req(`${SESSION_COOKIE}=${you.id}.forged`)), null);
    assert.equal(await currentUser(req(`${SESSION_COOKIE}=someoneelse.${cookie.split(".").pop()}`)), null);
    assert.equal(await currentUser(new Request("http://localhost/api/session")), null);
  });
});

import { errorResponse } from "@/lib/errors";
import { prisma } from "@/lib/db";
import { seedDemo } from "@/lib/seed-data";
import { clearedSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

// POST /api/demo/reset — wipes the local SQLite file and re-seeds students, 14 live pools and a week of history.
// Disabled in production unless ALLOW_DEMO_RESET=1.
export async function POST() {
  try {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_RESET !== "1") {
      return Response.json({ error: "Demo reset is disabled in production.", code: "FORBIDDEN" }, { status: 403 });
    }
    const result = await seedDemo(prisma);
    // Old user ids no longer exist after a reseed, so drop the stale cookie.
    return Response.json({ ok: true, ...result }, { headers: { "Set-Cookie": clearedSessionCookie() } });
  } catch (e) {
    return errorResponse(e);
  }
}

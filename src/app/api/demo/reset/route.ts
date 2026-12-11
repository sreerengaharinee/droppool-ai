import { errorResponse } from "@/lib/errors";
import { prisma } from "@/lib/db";
import { seedDemo } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

// POST /api/demo/reset — wipes the local SQLite file's pools and re-seeds the 5 live campus pools with fresh timers.
export async function POST() {
  try {
    return Response.json({ ok: true, ...(await seedDemo(prisma)) });
  } catch (e) {
    return errorResponse(e);
  }
}

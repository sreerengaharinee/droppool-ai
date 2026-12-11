import { errorResponse } from "@/lib/errors";
import { readJson, noStore } from "@/lib/http";
import { advancePool } from "@/lib/pools";
import type { PoolStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

// POST /api/pools/:id/advance  — demo lifecycle: OPEN -> DELIVERING -> DISSOLVED. Optional body { to: "DELIVERING" | "DISSOLVED" }
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const body = await readJson<{ to?: PoolStatus }>(req);
    return Response.json({ pool: await advancePool(id, body.to) }, { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

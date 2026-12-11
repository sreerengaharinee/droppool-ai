import { errorResponse } from "@/lib/errors";
import { readJson, noStore } from "@/lib/http";
import { leavePool } from "@/lib/pools";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// POST /api/pools/:id/leave  { memberId? } — release your seat while the pool is still OPEN
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const body = await readJson<{ memberId?: string }>(req);
    const user = await currentUser(req);
    const pool = await leavePool(id, { memberId: body.memberId, userId: user?.id });
    return Response.json({ pool }, { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

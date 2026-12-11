import { errorResponse } from "@/lib/errors";
import { noStore } from "@/lib/http";
import { getPoolState } from "@/lib/pools";

export const dynamic = "force-dynamic";

// GET /api/pools/:idOrRoomCode — full live pool state (works for dissolved rooms too, so clients can show the goodbye screen)
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    return Response.json({ pool: await getPoolState(id) }, { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

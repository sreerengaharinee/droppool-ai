import { errorResponse } from "@/lib/errors";
import { readJson, noStore } from "@/lib/http";
import { joinPool, type JoinInput } from "@/lib/pools";

export const dynamic = "force-dynamic";

// POST /api/pools/:id/join  { name, menuItemId | itemName, tip: 1 | 1.5 | 2 }
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const body = await readJson<JoinInput>(req);
    const result = await joinPool(id, body);
    return Response.json(result, { status: 201, headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

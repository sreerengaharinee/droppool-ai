import { errorResponse } from "@/lib/errors";
import { readJson, noStore } from "@/lib/http";
import { joinPool, type JoinInput } from "@/lib/pools";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// POST /api/pools/:id/join  { name?, menuItemId | itemName, tipPercent?: 0|10|15|20 (default 15) | tipCents? }
// If a student is signed in and sends no `name`, the seat is booked on their account.
// Sending a `name` books a guest seat (used by the demo "simulated classmate" button).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const body = await readJson<JoinInput>(req);
    const user = body.name ? null : await currentUser(req);
    const result = await joinPool(id, { ...body, userId: user?.id ?? null });
    return Response.json(result, { status: 201, headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

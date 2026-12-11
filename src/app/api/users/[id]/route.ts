import { errorResponse } from "@/lib/errors";
import { noStore } from "@/lib/http";
import { findUser, getUserProfile } from "@/lib/users";

export const dynamic = "force-dynamic";

// GET /api/users/:idOrHandle — a student's profile, order history and lifetime savings
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    return Response.json(await getUserProfile(await findUser(id)), { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

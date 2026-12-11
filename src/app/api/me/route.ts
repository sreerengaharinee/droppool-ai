import { ApiError, errorResponse } from "@/lib/errors";
import { noStore } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { getUserProfile } from "@/lib/users";

export const dynamic = "force-dynamic";

// GET /api/me — profile, order history and lifetime savings for the signed-in student
export async function GET(req: Request) {
  try {
    const user = await currentUser(req);
    if (!user) throw new ApiError(401, "NOT_SIGNED_IN", "Sign in to see your orders.");
    return Response.json(await getUserProfile(user), { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

import { ApiError, errorResponse } from "@/lib/errors";
import { readJson, noStore } from "@/lib/http";
import { clearedSessionCookie, currentUser, sessionCookie } from "@/lib/session";
import { findUser, toUserDTO } from "@/lib/users";

export const dynamic = "force-dynamic";

// GET /api/session — who am I? { user: UserDTO | null }
export async function GET(req: Request) {
  try {
    const user = await currentUser(req);
    return Response.json({ user: user ? toUserDTO(user) : null }, { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

// POST /api/session { userId | handle } — demo sign-in: pick a student account (no password in this build)
export async function POST(req: Request) {
  try {
    const body = await readJson<{ userId?: string; handle?: string }>(req);
    const key = body.userId ?? body.handle;
    if (!key) throw new ApiError(400, "BAD_USER", "Pass userId or handle.");
    const user = await findUser(String(key));
    return Response.json({ user: toUserDTO(user) }, { headers: { ...noStore, "Set-Cookie": sessionCookie(user.id) } });
  } catch (e) {
    return errorResponse(e);
  }
}

// DELETE /api/session — sign out
export async function DELETE() {
  return Response.json({ user: null }, { headers: { ...noStore, "Set-Cookie": clearedSessionCookie() } });
}


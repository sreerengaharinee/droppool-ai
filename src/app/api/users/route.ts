import { errorResponse } from "@/lib/errors";
import { noStore } from "@/lib/http";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

// GET /api/users — the demo student directory
export async function GET() {
  try {
    const users = await listUsers();
    return Response.json({ users, count: users.length }, { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

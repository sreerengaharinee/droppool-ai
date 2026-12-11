import { errorResponse } from "@/lib/errors";
import { noStore } from "@/lib/http";
import { getStats } from "@/lib/pools";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getStats(), { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

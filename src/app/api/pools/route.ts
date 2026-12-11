import { errorResponse } from "@/lib/errors";
import { readJson, noStore } from "@/lib/http";
import { createPool, listActivePools, type CreatePoolInput } from "@/lib/pools";

export const dynamic = "force-dynamic";

// GET /api/pools?pickupSpot=Main%20Library%20Steps&cuisine=Thai  — active (OPEN + DELIVERING) pools only
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const pools = await listActivePools({ pickupSpot: url.searchParams.get("pickupSpot"), cuisine: url.searchParams.get("cuisine") });
    return Response.json({ pools, count: pools.length, serverNow: new Date().toISOString() }, { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

// POST /api/pools  { restaurantKey | (restaurant + menu), pickupSpot }
export async function POST(req: Request) {
  try {
    const body = await readJson<CreatePoolInput>(req);
    const pool = await createPool(body);
    return Response.json({ pool }, { status: 201, headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

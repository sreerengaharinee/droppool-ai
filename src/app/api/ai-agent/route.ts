import { askConcierge } from "@/lib/concierge";
import { ApiError, errorResponse } from "@/lib/errors";
import { readJson, noStore } from "@/lib/http";

export const dynamic = "force-dynamic";

// POST /api/ai-agent  { message: "spicy noodles under $14 near Main Library" }
// Uses ANTHROPIC_API_KEY / OPENAI_API_KEY if present, otherwise the built-in offline matcher.
export async function POST(req: Request) {
  try {
    const body = await readJson<{ message?: string; query?: string }>(req);
    const message = String(body.message ?? body.query ?? "").trim();
    if (message.length < 2) throw new ApiError(400, "EMPTY_MESSAGE", "Tell your AI what you're craving, e.g. 'spicy noodles under $14 near Main Library'.");
    return Response.json(await askConcierge(message), { headers: noStore });
  } catch (e) {
    return errorResponse(e);
  }
}

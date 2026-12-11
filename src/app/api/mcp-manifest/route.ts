import { origin } from "@/lib/http";
import { buildManifest } from "@/lib/mcp";

export const dynamic = "force-dynamic";

// GET /api/mcp-manifest — tool manifest any student's AI (Claude, ChatGPT, …) can use to find & join pools
export async function GET(req: Request) {
  return Response.json(buildManifest(origin(req)), { headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
}

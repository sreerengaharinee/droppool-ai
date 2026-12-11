import { readJson, origin } from "@/lib/http";
import { handleRpc } from "@/lib/mcp";

export const dynamic = "force-dynamic";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, mcp-session-id, mcp-protocol-version", "Access-Control-Allow-Methods": "POST, OPTIONS" };

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// Real (minimal, stateless) MCP endpoint: JSON-RPC 2.0 over HTTP. Supports initialize, ping, tools/list, tools/call.
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await readJson<unknown>(req);
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers: cors });
  }
  try {
    const o = origin(req);
    if (Array.isArray(body)) {
      const out = (await Promise.all(body.map((b) => handleRpc(b, o)))).filter(Boolean);
      return out.length ? Response.json(out, { headers: cors }) : new Response(null, { status: 202, headers: cors });
    }
    const res = await handleRpc(body as Parameters<typeof handleRpc>[0], o);
    return res ? Response.json(res, { headers: cors }) : new Response(null, { status: 202, headers: cors });
  } catch (e) {
    console.error("[droppool] mcp error", e);
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: "Internal error" } }, { status: 500, headers: cors });
  }
}

export function GET() {
  return Response.json({ error: "This is a POST-only MCP endpoint. See /api/mcp-manifest." }, { status: 405, headers: { ...cors, Allow: "POST, OPTIONS" } });
}

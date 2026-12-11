// Minimal, stateless MCP server (JSON-RPC 2.0 over HTTP) + the public manifest describing it.
import { askConcierge } from "./concierge";
import { ApiError } from "./errors";
import { advancePool, getPoolState, getStats, joinPool, listActivePools } from "./pools";
import { PICKUP_SPOTS } from "./catalog";
import { money } from "./pricing";
import type { PoolState } from "./types";

export const TOOLS = [
  {
    name: "search_pools",
    description: "List live DropPool food pools near campus. Optionally filter by pickup spot and cuisine. Only OPEN and DELIVERING pools are returned.",
    inputSchema: {
      type: "object",
      properties: {
        pickupSpot: { type: "string", enum: PICKUP_SPOTS.map((s) => s.name), description: "Campus pickup pin" },
        cuisine: { type: "string", description: "e.g. Chinese, Halal, Pizza, Thai, Healthy" },
      },
    },
    http: { method: "GET", path: "/api/pools" },
  },
  {
    name: "get_pool",
    description: "Get the full live state of one pool: menu, joined students, itemized cart, split fees, sales tax, and how much each student saves on fees and on the tax charged on those fees. Accepts a pool id or 6-character room code.",
    inputSchema: { type: "object", properties: { poolId: { type: "string", description: "Pool id or room code" } }, required: ["poolId"] },
    http: { method: "GET", path: "/api/pools/{poolId}" },
  },
  {
    name: "ask_concierge",
    description: "Natural-language food concierge. Describe a craving, budget and location (e.g. 'spicy noodles under $14 near Main Library') and get the best open pool + dish.",
    inputSchema: { type: "object", properties: { message: { type: "string" } }, required: ["message"] },
    http: { method: "POST", path: "/api/ai-agent" },
  },
  {
    name: "join_pool",
    description: "Join an OPEN pool: reserves a dish (rider tip is optional, 15% by default) and recalculates everyone's split fees and tax. Only call after the student confirms the dish, pool and tip.",
    inputSchema: {
      type: "object",
      properties: {
        poolId: { type: "string", description: "Pool id or room code" },
        name: { type: "string", description: "Student's display name" },
        menuItemId: { type: "string" },
        itemName: { type: "string", description: "Alternative to menuItemId" },
        tipPercent: { type: "number", enum: [0, 10, 15, 20], description: "Optional rider tip as a percent of the food total (default 15)" },
      },
      required: ["poolId", "name"],
    },
    http: { method: "POST", path: "/api/pools/{poolId}/join" },
  },
  {
    name: "campus_stats",
    description: "Campus totals for the last 7 days: money saved by pooling (fees plus the tax charged on fees), the tax portion, active pools and students.",
    inputSchema: { type: "object", properties: {} },
    http: { method: "GET", path: "/api/stats" },
  },
] as const;

export function buildManifest(origin: string) {
  return {
    schema_version: "2025-03-26",
    name: "droppool",
    display_name: "DropPool — Campus Food Pooling",
    version: "1.0.0",
    description:
      "Discover and join 30-minute food pools that deliver to one campus pickup pin. One shared delivery fee replaces many, so students pay less in fees and less sales tax on those fees. Sales tax on the food itself is unchanged.",
    transport: { type: "streamable-http", url: `${origin}/api/mcp` },
    auth: { type: "none", note: "Local demo build — no credentials required." },
    capabilities: { tools: { listChanged: false } },
    tools: TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
      rest: { method: t.http.method, url: `${origin}${t.http.path}` },
    })),
    connect: {
      claude_desktop: {
        note: "Add to claude_desktop_config.json (uses the mcp-remote bridge)",
        config: { mcpServers: { droppool: { command: "npx", args: ["-y", "mcp-remote", `${origin}/api/mcp`] } } },
      },
      claude_code: `claude mcp add --transport http droppool ${origin}/api/mcp`,
      chatgpt_and_others: `Point any MCP-capable client at ${origin}/api/mcp, or call the REST tools above directly.`,
    },
    pickup_spots: PICKUP_SPOTS.map((s) => s.name),
    fee_model: {
      rider_tip_percent_options: [0, 10, 15, 20],
      tax: "Sales tax applies to food and (where taxable) to delivery/service fees. Pooling reduces the fees, and therefore the tax charged on them; it does not change tax on the food.",
      join_window_minutes: 30,
      delivery_window_minutes: 30,
      lifecycle: ["OPEN", "DELIVERING", "DISSOLVED"],
    },
  };
}

/* --------------------------- JSON-RPC handling --------------------------- */

const text = (obj: unknown) => ({ content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }] });

function slim(p: PoolState) {
  return {
    poolId: p.id,
    roomCode: p.code,
    restaurant: p.restaurant,
    cuisine: p.cuisine,
    pickupSpot: p.pickupSpot,
    status: p.status,
    minutesLeft: Math.ceil(p.secondsLeft / 60),
    studentsIn: p.memberCount,
    savedOnFeesAndTax: money(p.totals.savedCents),
    taxSaved: money(p.totals.taxSavedCents),
    yourEstFeesAndFeeTaxIfYouJoin: money(p.estimate.yourFeesCents),
    soloFeesAndFeeTax: money(p.estimate.soloFeesCents),
    menu: p.menu.map((i) => ({ menuItemId: i.id, name: i.name, price: money(i.priceCents), spice: i.spice })),
  };
}

async function callTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "search_pools": {
      const pools = await listActivePools({ pickupSpot: args.pickupSpot as string | undefined, cuisine: args.cuisine as string | undefined });
      return text(pools.map(slim));
    }
    case "get_pool":
      return text(await getPoolState(String(args.poolId)));
    case "ask_concierge":
      return text(await askConcierge(String(args.message ?? "")));
    case "join_pool": {
      const { pool, member } = await joinPool(String(args.poolId), {
        name: String(args.name ?? ""),
        menuItemId: args.menuItemId as string | undefined,
        itemName: args.itemName as string | undefined,
        tipPercent: args.tipPercent as number | undefined,
        viaAgent: true,
      });
      return text({
        joined: true,
        pool: slim(pool),
        you: { name: member.name, dish: member.itemName, fees: money(member.feesCents), tax: money(member.foodTaxCents + member.feeTaxCents), soloFees: money(member.soloFeesCents), saved: money(member.savedCents), taxSaved: money(member.taxSavedCents), tip: money(member.tipCents), total: money(member.totalCents) },
        roomUrl: `/pool/${pool.id}`,
      });
    }
    case "campus_stats":
      return text(await getStats());
    default:
      throw new ApiError(404, "UNKNOWN_TOOL", `Unknown tool: ${name}`);
  }
}

interface RpcReq {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

/** Returns null for notifications (no response body). */
export async function handleRpc(req: RpcReq, origin: string): Promise<object | null> {
  const id = req.id ?? null;
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

  if (req.id === undefined && req.method?.startsWith("notifications/")) return null;

  switch (req.method) {
    case "initialize":
      return ok({
        protocolVersion: (req.params?.protocolVersion as string) || "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "droppool", version: "1.0.0" },
        instructions: `DropPool pools campus food orders into one pickup pin. Use search_pools or ask_concierge, confirm with the student, then join_pool. Manifest: ${origin}/api/mcp-manifest`,
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case "tools/call": {
      const name = String(req.params?.name ?? "");
      try {
        return ok(await callTool(name, (req.params?.arguments as Record<string, unknown>) ?? {}));
      } catch (e) {
        if (e instanceof ApiError) return ok({ isError: true, content: [{ type: "text", text: `${e.code}: ${e.message}` }] });
        throw e;
      }
    }
    default:
      return fail(-32601, `Method not found: ${req.method}`);
  }
}

export { advancePool };

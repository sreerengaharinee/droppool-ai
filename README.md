<div align="center">

# 💧 DropPool

**Food pools that dissolve after dinner.**
AI-connected campus group ordering — one pickup pin, tiny tips, big rider payout.

`Next.js 15` · `TypeScript` · `Tailwind` · `Prisma + SQLite` · `MCP-ready` · **zero cloud keys**

</div>

---

## The problem

Ordering food alone on a college campus is a bad deal:

- A single $11 bowl picks up **~$8 in delivery, service and small-order fees**.
- Ten students order from the same place at the same time, and ten riders make ten trips.
- The rider gets one lonely tip, and we all pay for the inefficiency.

## The solution

**DropPool turns that waste into a group order that lasts one hour and then disappears.**

1. 🕐 **30 minutes to join & buy.** A student opens (or joins) a pool for a restaurant. A strict countdown runs.
2. 🛵 **30 minutes of express delivery** to **one shared campus pin** (Main Library Steps, Founders Hall Lobby, Student Center Plaza or West Dorm Gate), with a 4-digit pickup pass.
3. 💨 **The room dissolves.** Once everyone has picked up, the group vanishes from the lobby. There's no group chat, no leftover state, nothing to mute.

Because the whole pool shares **one delivery fee**, each student's fees fall from roughly **$7–9 to about $1–2**. Each student tips only **$1, $1.50 or $2**, and the pool turns those micro-tips into a **$6–$12 tip for the rider**.

And because every pool is exposed through an **MCP manifest + a real MCP endpoint**, a student's own AI (Claude, ChatGPT, anything MCP-capable) can say *"spicy noodles under $14 near Main Library"*, scan the live pools, explain the best deal and join it with one click.

## Highlights

| | |
|---|---|
| **Live lobby** | Filter by pickup pin and cuisine. Cards show a ticking countdown, students in, *"Your Est. Fees $1.65 (vs $8.90 solo)"* and the pooled rider tip. |
| **Temporary pool room** | Room code, countdown ring, an Among-Us-style crew of everyone in the pool, a live itemized cart and a live fee split that recalculates for **everyone** every time someone joins. |
| **Exact price check** | Pick a dish and a $1 / $1.50 / $2 tip, and see *Solo vs DropPool* line by line before you click **Join & Purchase**. |
| **Ephemeral lifecycle** | `OPEN → DELIVERING → DISSOLVED`. Timers advance automatically, and the **Hackathon Demo Controls** bar jumps through them in seconds. |
| **AI concierge** | Natural-language search that works **100% offline** (built-in intent / budget / location / savings matcher). It upgrades to Claude or ChatGPT automatically if a key is in `.env`. |
| **MCP ready** | `GET /api/mcp-manifest` describes the tools, and `POST /api/mcp` is a working (minimal, stateless) JSON-RPC MCP server. |
| **Zero setup cost** | SQLite file database. No Docker, no cloud, no API keys. |

## Tech stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 3** + **Lucide React** icons
- **Prisma 6** ORM on a local **SQLite** file (`prisma/dev.db`)
- **tsx** for the seed script
- Optional: `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` for an LLM-backed concierge

## 3-step setup

```bash
# 1. Install (also generates the Prisma client)
npm install

# 2. Create the SQLite database and seed 5 live campus pools
npm run setup

# 3. Run it
npm run dev        # → http://localhost:3000
```

`.env` is already provided for local use (`DATABASE_URL="file:./dev.db"`). Pools run on real 30-minute timers, so if they expire while you're polishing your demo, click **Reset demo data** at the bottom of the lobby (or run `npm run db:reset`) to get fresh timers.

### Seeded demo data

| Pool | Pickup pin | Cuisine | Students in |
|---|---|---|---|
| Xi'an Famous Foods | Main Library Steps | Chinese | 4 |
| The Halal Guys | Student Center Plaza | Halal | 5 |
| Joe's Pizza | Founders Hall Lobby | Pizza | 3 |
| Thai Villa | West Dorm Gate | Thai | 4 |
| Sweetgreen | Main Library Steps | Healthy | 4 |

Two more restaurants (Los Tacos No. 1, Bonchon Chicken) are available through **Start a Pool**.

## 60-second demo script

1. Open the lobby, then filter by **Main Library Steps** and show the savings and tip badges.
2. Click **Connect Your AI**. Ask *"spicy noodles under $14 near Main Library"* and watch it scan the pools, then hit **Auto-Join This Pool**.
3. In the room, watch the crew grow. Use **+ Simulated classmate** and see everyone's fees drop live.
4. Click **Fast-Forward: Close 30m Window & Dispatch** to get the 30-minute delivery countdown and a 4-digit pickup pass.
5. Click **Confirm Pickup & Dissolve Group**. The room dissolves and the pool is gone from the lobby.

## API & MCP endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/pools` | Active pools (`OPEN` + `DELIVERING`; `DISSOLVED` hidden). Filters: `?pickupSpot=Main Library Steps&cuisine=Thai` |
| `POST` | `/api/pools` | Create a pool: `{ "restaurantKey": "xian", "pickupSpot": "Main Library Steps" }`. It gets a generated 6-char room code, a 30-min deadline and the restaurant menu. A custom `restaurant` + `menu[]` is also accepted. |
| `GET` | `/api/pools/:id` | Full live state by id **or room code**: menu, members, itemized cart, per-student split fees, solo-vs-pooled savings and total rider tip. |
| `POST` | `/api/pools/:id/join` | `{ "name", "menuItemId" \| "itemName", "tip": 1 \| 1.5 \| 2 }`. Adds the student, saves it to SQLite and recalculates everyone's fees. |
| `POST` | `/api/pools/:id/advance` | Demo lifecycle: `OPEN → DELIVERING` (adds a 30-min ETA + 4-digit pickup code), then `DELIVERING → DISSOLVED`. |
| `POST` | `/api/ai-agent` | `{ "message": "spicy noodles under $14 near Main Library" }`. Returns the best pool + dish, an explanation, alternatives and a reasoning trace. |
| `GET` | `/api/mcp-manifest` | MCP / tool manifest: tools, schemas, transport URL and connect snippets. |
| `POST` | `/api/mcp` | Minimal stateless MCP server (JSON-RPC 2.0): `initialize`, `ping`, `tools/list`, `tools/call`. |
| `GET` | `/api/stats` | Campus totals for the header pill. |
| `POST` | `/api/demo/reset` | Wipes pools and re-seeds the 5 live campus pools with fresh timers. |

### MCP tools

`search_pools` · `get_pool` · `ask_concierge` · `join_pool` · `campus_stats`

```bash
# Claude Code
claude mcp add --transport http droppool http://localhost:3000/api/mcp

# Quick smoke test
curl -s localhost:3000/api/mcp -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

For Claude Desktop (via the `mcp-remote` bridge), copy the config shown in the app's **Connect Your AI** drawer.

## How the money works

All amounts are stored in integer cents. Each pool carries its own fee schedule (see `src/lib/catalog.ts`):

```
Solo     = delivery fee + 15% service + small-order fee (under threshold)  + ~$4 rider tip
DropPool = (ONE group delivery fee ÷ students) + 3% service               + $1–$2 micro-tip
```

The group delivery fee is split with exact cent remainders, so shares always sum to the real fee. Every join re-splits it, and everyone's fee goes down. The pricing is **illustrative** (the fee numbers are demo assumptions, not a real restaurant or delivery-partner rate card), and checkout is simulated, so no card is charged.

### Lifecycle rules

- `OPEN` pools stop accepting joins when the 30-minute timer ends, and then auto-dispatch (or dissolve if empty).
- `DELIVERING` pools show a 30-minute arrival countdown and a unique 4-digit pickup pass. An uncollected pool auto-dissolves 20 minutes after arrival.
- `DISSOLVED` pools are archived in SQLite (so campus totals stay honest) but hidden from the lobby.

## Project layout

```
prisma/schema.prisma    SQLite models: Pool, MenuItem, Member, CampusStat
prisma/seed.ts          Seeds the 5 live campus pools (logic in src/lib/seed-data.ts)
src/lib/pricing.ts      Pure money math shared by server + client
src/lib/pools.ts        Lifecycle, fee splitting, join/advance logic
src/lib/concierge.ts    Offline matcher + optional Claude/OpenAI upgrade
src/lib/mcp.ts          MCP manifest + JSON-RPC handler
src/app/api/**          Route handlers
src/app/page.tsx        Lobby
src/components/PoolRoom Temporary pool room + demo controls
src/components/AIDrawer "Connect Your AI" drawer
```

## Scripts

| Command | What it does |
|---|---|
| `npm run setup` | Push the schema (and generate the client), then seed |
| `npm run dev` / `build` / `start` | Standard Next.js |
| `npm run db:reset` | Wipe and re-seed the database |
| `npm run lint` | Type-check (`tsc --noEmit`) |

## Optional: real LLM concierge

Add **one** of these to `.env` and `/api/ai-agent` will let the model choose the final deal from live pool data. The response is validated against real pools and dishes, and if the call fails it silently falls back to the offline matcher.

```bash
ANTHROPIC_API_KEY=...   # optional ANTHROPIC_MODEL
OPENAI_API_KEY=...      # optional OPENAI_MODEL
```

---

<div align="center">Built for a NYC college hackathon. Split the fees, spoil the rider. 💧</div>

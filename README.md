<div align="center">

# 💧 DropPool

**Food pools that dissolve after dinner.**
AI-connected campus group ordering — one pickup pin, one shared delivery fee, less tax on fees.

`Next.js 15` · `TypeScript` · `Tailwind` · `Prisma + Postgres` · `MCP-ready` · **no API keys needed**

</div>

---

## The problem

Ordering food alone on a college campus is a bad deal:

- A single $11 bowl picks up **~$8 in delivery, service and small-order fees**.
- Ten students order from the same place at the same time, and ten riders make ten trips.
- Those fees are often **taxed too**, so you pay sales tax on the delivery and service charges as well as on the food.

## The solution

**DropPool turns that waste into a group order that lasts one hour and then disappears.**

1. 🕐 **30 minutes to join & buy.** A student opens (or joins) a pool for a restaurant. A strict countdown runs.
2. 🛵 **30 minutes of express delivery** to **one shared campus pin** (Main Library Steps, Founders Hall Lobby, Student Center Plaza or West Dorm Gate), with a 4-digit pickup pass.
3. 💨 **The room dissolves.** Once everyone has picked up, the group vanishes from the lobby. There's no group chat, no leftover state, nothing to mute.

Because the whole pool shares **one delivery fee**, each student's fees fall from roughly **$7–9 to about $1.50–3**. Where fees are taxable, the tax charged on them shrinks with them, and the app shows that **tax saved** as its own line on every receipt.

> **What pooling can and can't do about tax.** Sales tax on the *food* is set by law and is identical solo or pooled. DropPool only reduces the tax charged on *fees* (about 50¢ per order at an 8.75% rate), so most of the savings are the fees themselves. The app shows both numbers separately and says so. Riders can still be tipped: the tip is optional (None / 10% / 15% / 20%, 15% by default).

And because every pool is exposed through an **MCP manifest + a real MCP endpoint**, a student's own AI (Claude, ChatGPT, anything MCP-capable) can say *"spicy noodles under $14 near Main Library"*, scan the live pools, explain the best deal and join it with one click.

## Highlights

| | |
|---|---|
| **Live lobby** | 14 live pools. Filter by pickup pin and cuisine. Cards show a ticking countdown, students in, *"Your fees + tax on fees $2.06 (vs $15.55 solo)"* and what you'd save, tax included. |
| **Students & accounts** | 60 demo students with real-sounding names, majors and dorms. The app opens signed in as the demo "you" account; switch students from the account menu. Order history, lifetime savings and tax saved live on **My orders** (`/me`). |
| **Temporary pool room** | Room code, countdown ring, an Among-Us-style crew of everyone in the pool, a live itemized cart and a live fee split that recalculates for **everyone** every time someone joins. |
| **Exact price check** | Pick a dish and an optional tip, and see *Solo vs DropPool* line by line (food tax, delivery, service, small-order fee, **tax on fees**) before you click **Join & Purchase**. |
| **Ephemeral lifecycle** | `OPEN → DELIVERING → DISSOLVED`. Timers advance automatically, and the **Demo controls** bar jumps through them in seconds. |
| **AI concierge** | Natural-language search that works **100% offline** (built-in intent / budget / location / savings matcher). It upgrades to Claude or ChatGPT automatically if a key is in `.env`. |
| **MCP ready** | `GET /api/mcp-manifest` describes the tools, and `POST /api/mcp` is a working (minimal, stateless) JSON-RPC MCP server. |
| **Cheap to run** | One Postgres database (local, or Neon's free tier on Vercel). No API keys needed. |

## Tech stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 3** + **Lucide React** icons
- **Prisma 6** ORM on **Postgres** (local server in dev, Neon on Vercel)
- **tsx** for the seed script
- Optional: `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` for an LLM-backed concierge

## 3-step setup

```bash
# 0. Start a local Postgres (skip if you already have one, or paste a Neon connection string into .env)
docker run -d --name droppool-db -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=droppool postgres:16

# 1. Install (also generates the Prisma client) and create your .env
npm install
cp .env.example .env

# 2. Create the tables and seed 60 students, 14 live pools and a week of order history
npm run setup

# 3. Run it
npm run dev        # → http://localhost:3000
```

`.env.example` points `DATABASE_URL` at that local Postgres. Pools run on real 30-minute timers, so if they expire while you're polishing your demo, click **Reset demo data** at the bottom of the lobby (or run `npm run db:reset`) to get fresh timers.

> **Upgrading from an older checkout?** The database moved from SQLite to Postgres and the schema gained `User`, tax columns and member `userId`. Point `DATABASE_URL` at a Postgres database (the old `prisma/dev.db` is no longer used) and run `npm run setup`. `setup` skips seeding if the database already has data; `npm run db:reset` wipes it and re-seeds.

## Deploy to Vercel

1. Import the repo in Vercel (already done if you connected GitHub).
2. **Storage → Create Database → Neon**, and connect it to the project. This sets `DATABASE_URL` for you.
3. Set `SESSION_SECRET` to a long random string (Project → Settings → Environment Variables).
4. Create the tables and seed once, from your machine, with the production `DATABASE_URL` (`vercel env pull .env.production.local`, then `DATABASE_URL=… npm run setup`).
5. Optional: set `ALLOW_DEMO_RESET=1` so the lobby's **Reset demo data** button works in production. Seeded pools run on real 30-minute timers, so a deployed demo empties out unless someone resets it. That endpoint wipes the database for anyone who calls it, so only enable it on a demo-only deployment.

### Seeded demo data

**14 live pools** (12 open, 2 out for delivery) across the four campus pickup pins:

| Restaurant | Cuisine | Restaurant | Cuisine |
|---|---|---|---|
| Xi'an Famous Foods (×2) | Chinese | Curry Leaf Kitchen | Indian |
| The Halal Guys (×2) | Halal | Sushi Nakama | Japanese |
| Joe's Pizza | Pizza | Smash Shack | Burgers |
| Thai Villa | Thai | Saigon Corner | Vietnamese |
| Sweetgreen | Healthy | Olive & Fig | Mediterranean |
| Los Tacos No. 1 | Mexican | Bonchon Chicken | Korean |

Curry Leaf Kitchen, Sushi Nakama, Smash Shack, Saigon Corner and Olive & Fig are **invented** demo restaurants. The other seven use real brand names with made-up menus and prices, so treat them as sample data.

**60 students** (the first, `Sreerenga Harinee`, is the demo "you" — edit `src/lib/demo-users.ts` to make it yours) plus **11 dissolved pools** from the past week, so profiles, lifetime savings and the header stats are computed from real orders instead of hard-coded numbers.

## 60-second demo script

1. Open the lobby, then filter by **Main Library Steps** and show the savings and tax badges.
2. Click **Connect Your AI**. Ask *"spicy noodles under $14 near Main Library"* and watch it scan the pools, then hit **Auto-Join This Pool**.
3. In the room, watch the crew grow. Use **+ Simulated classmate** and see everyone's fees drop live.
4. Click **Fast-Forward: Close 30m Window & Dispatch** to get the 30-minute delivery countdown and a 4-digit pickup pass.
5. Click **Confirm Pickup & Dissolve Group**. The room dissolves and the pool is gone from the lobby.

## API & MCP endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/pools` | Active pools (`OPEN` + `DELIVERING`; `DISSOLVED` hidden). Filters: `?pickupSpot=Main Library Steps&cuisine=Thai` |
| `POST` | `/api/pools` | Create a pool: `{ "restaurantKey": "xian", "pickupSpot": "Main Library Steps" }`. It gets a generated 6-char room code, a 30-min deadline and the restaurant menu. A custom `restaurant` + `menu[]` is also accepted. |
| `GET` | `/api/pools/:id` | Full live state by id **or room code**: menu, members, itemized cart, per-student split fees and tax, solo-vs-pooled savings (fees and tax on fees) and rider tips. |
| `POST` | `/api/pools/:id/join` | `{ "menuItemId" \| "itemName", "tipPercent": 0 \| 10 \| 15 \| 20 }` (default 15; `tipCents` also accepted, max $25). Books the signed-in student's account, or pass `"name"` for a guest seat. Recalculates everyone's fees and tax. |
| `POST` | `/api/pools/:id/leave` | Release your seat while the pool is `OPEN`; everyone else's fees are recalculated. |
| `GET` `POST` `DELETE` | `/api/session` | Who am I / demo sign-in (`{ "userId" \| "handle" }`) / sign out. Signed, HttpOnly cookie. |
| `GET` | `/api/users`, `/api/users/:idOrHandle` | Student directory; a student's profile, order history and lifetime savings. |
| `GET` | `/api/me` | The signed-in student's profile and order history (401 if signed out). |
| `POST` | `/api/pools/:id/advance` | Demo lifecycle: `OPEN → DELIVERING` (adds a 30-min ETA + 4-digit pickup code), then `DELIVERING → DISSOLVED`. |
| `POST` | `/api/ai-agent` | `{ "message": "spicy noodles under $14 near Main Library" }`. Returns the best pool + dish, an explanation, alternatives and a reasoning trace. |
| `GET` | `/api/mcp-manifest` | MCP / tool manifest: tools, schemas, transport URL and connect snippets. |
| `POST` | `/api/mcp` | Minimal stateless MCP server (JSON-RPC 2.0): `initialize`, `ping`, `tools/list`, `tools/call`. |
| `GET` | `/api/stats` | Last-7-days campus totals (saved on fees + tax, tax portion, orders, active pools), computed from real orders. |
| `POST` | `/api/demo/reset` | Wipes the database and re-seeds students, live pools and history. Disabled in production unless `ALLOW_DEMO_RESET=1`. |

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

All amounts are stored in integer cents. Each pool carries its own fee schedule and tax rate (see `src/lib/catalog.ts`; the campus rate is 8.75%):

```
Solo     = food + tax(food) + [delivery + 15% service + small-order fee] + tax(those fees) + tip
DropPool = food + tax(food) + [ONE group delivery fee ÷ students + 3% service] + tax(those fees) + tip
```

- **Tax saved** is the reduction in `tax(those fees)`. `tax(food)` is identical either way, so pooling never changes it.
- **Total saved** = fees saved + tax saved, and the two always add up to the cent (`savingsBetween` in `src/lib/pricing.ts`, covered by tests).
- Tip is optional and a percentage of the food subtotal. It is the same solo or pooled, so it never inflates the savings.
- The group delivery fee is split with exact cent remainders, so shares always sum to the real fee. Every join or leave re-splits it.
- The pricing is **illustrative**: the fee numbers and tax rate are demo assumptions, not a real restaurant or delivery-partner rate card, and whether fees are taxable depends on the jurisdiction (`feesTaxable`). This is not tax advice. Checkout is simulated, so no card is charged.

### Lifecycle rules

- `OPEN` pools stop accepting joins when the 30-minute timer ends, and then auto-dispatch (or dissolve if empty).
- `DELIVERING` pools show a 30-minute arrival countdown and a unique 4-digit pickup pass. An uncollected pool auto-dissolves 20 minutes after arrival.
- `DISSOLVED` pools are archived in the database (so campus totals stay honest) but hidden from the lobby.

## Project layout

```
prisma/schema.prisma    Postgres models: User, Pool, MenuItem, Member
prisma/seed.ts          Seeds students, live pools and history (logic in src/lib/seed-data.ts)
src/lib/demo-users.ts   The demo students (edit the first row to make it you)
src/lib/pricing.ts      Pure fee + tax math shared by server + client
src/lib/pools.ts        Lifecycle, fee splitting, join/leave/advance, campus stats
src/lib/session.ts      Signed-cookie demo sessions
src/lib/users.ts        Profiles, order history, lifetime savings
tests/                  node:test suites (pricing + backend in a throwaway Postgres schema)
src/lib/concierge.ts    Offline matcher + optional Claude/OpenAI upgrade
src/lib/mcp.ts          MCP manifest + JSON-RPC handler
src/app/api/**          Route handlers
src/app/page.tsx        Lobby
src/components/PoolRoom Temporary pool room + demo controls
src/components/AIDrawer "Connect Your AI" drawer
src/app/me              "My orders & savings" page
```

## Scripts

| Command | What it does |
|---|---|
| `npm run setup` | Push the schema (and generate the client), then seed |
| `npm run dev` / `build` / `start` | Standard Next.js |
| `npm run db:reset` | Wipe and re-seed the database (also use it after pulling a schema change) |
| `npm test` | Pricing + backend tests, run in a throwaway Postgres schema (`TEST_DATABASE_URL`, default `postgresql://postgres:postgres@localhost:5432/droppool_test`) |
| `npm run lint` | Type-check (`tsc --noEmit`) |

## Optional: real LLM concierge

Add **one** of these to `.env` and `/api/ai-agent` will let the model choose the final deal from live pool data. The response is validated against real pools and dishes, and if the call fails it silently falls back to the offline matcher.

```bash
ANTHROPIC_API_KEY=...   # optional ANTHROPIC_MODEL
OPENAI_API_KEY=...      # optional OPENAI_MODEL
```

---

<div align="center">Built for a NYC college hackathon. One delivery fee, less tax on it. 💧</div>

import { listActivePools } from "./pools";
import { PICKUP_SPOTS } from "./catalog";
import { DEFAULT_TIP_PCT, estimateJoin, money, tipFor } from "./pricing";
import type { PoolState } from "./types";

export interface Recommendation {
  poolId: string;
  code: string;
  restaurant: string;
  emoji: string;
  cuisine: string;
  pickupSpot: string;
  secondsLeft: number;
  memberCount: number;
  itemId: string;
  itemName: string;
  itemCents: number;
  spice: number;
  tipCents: number; // default rider tip (15% of the dish)
  yourFeesCents: number; // pooled fees + tax on fees
  soloFeesCents: number; // solo fees + tax on fees
  savedCents: number; // fees + tax on fees saved
  taxSavedCents: number; // the tax-on-fees part of savedCents
  estTotalCents: number; // dish + sales tax + pooled fees + default tip
  score: number;
  reasons: string[];
  matched: boolean; // dish/pool actually matches the craving keywords
  withinBudget: boolean;
}

export interface Intent {
  budgetCents: number | null;
  spot: string | null;
  keywords: string[];
  wantsSpicy: boolean;
  dietary: string[];
  wantsCheap: boolean;
  inAHurry: boolean;
}

export interface ConciergeResult {
  mode: "local" | "anthropic" | "openai";
  query: string;
  intent: Intent;
  steps: string[];
  reply: string;
  recommendation: Recommendation | null;
  alternatives: Recommendation[];
}

const STOP = new Set([
  "i", "me", "my", "a", "an", "the", "and", "or", "for", "to", "of", "in", "on", "at", "near", "by", "with", "want", "wanna", "need", "get",
  "something", "anything", "food", "eat", "hungry", "craving", "cravings", "looking", "find", "some", "under", "below", "less", "than", "max",
  "around", "about", "budget", "up", "dollars", "bucks", "pool", "please", "can", "you", "could", "give", "show", "best", "good", "great",
  "pickup", "pick", "campus", "close", "closest", "nearby", "any", "is", "are", "there", "that", "this", "it", "im", "i'm", "lunch", "dinner", "late", "night",
]);

const LOCATION_ALIASES: [string, RegExp][] = [
  ["Main Library Steps", /\b(library|lib|main library|steps)\b/],
  ["Founders Hall Lobby", /\b(founders?|founder'?s hall|hall lobby)\b/],
  ["Student Center Plaza", /\b(student center|student centre|plaza|fountain|sc plaza)\b/],
  ["West Dorm Gate", /\b(west dorm|dorms?|west gate|dorm gate|west)\b/],
];

const SYNONYMS: Record<string, string[]> = {
  noodle: ["noodles"], noodles: ["noodles"], ramen: ["noodles"], pasta: ["noodles"],
  slice: ["pizza", "slice"], pizza: ["pizza"], pie: ["pizza"],
  salad: ["salad", "healthy"], healthy: ["healthy"], light: ["healthy", "salad"], green: ["healthy", "salad"], greens: ["salad", "healthy"], bowl: ["bowl"], bowls: ["bowl"],
  burger: ["burger"], sandwich: ["sandwich"], wrap: ["sandwich"],
  taco: ["taco"], tacos: ["taco"], mexican: ["mexican"],
  korean: ["korean"], wings: ["wings"], chicken: ["chicken"], beef: ["beef"], lamb: ["lamb"], pork: ["pork"], shrimp: ["shrimp"], salmon: ["salmon"], falafel: ["falafel"], gyro: ["gyro"],
  rice: ["rice"], soup: ["soup"], curry: ["curry"], dessert: ["dessert", "sweet"], sweet: ["sweet", "dessert"],
  thai: ["thai"], chinese: ["chinese"], halal: ["halal"], cold: ["cold"], cheese: ["cheese"], platter: ["platter"],
};

export function parseIntent(raw: string): Intent {
  const q = raw.toLowerCase();

  let budgetCents: number | null = null;
  const b =
    q.match(/(?:under|below|less than|<|max|up to|within|around|about|budget(?: of| is)?|for)\s*\$?\s*(\d+(?:\.\d{1,2})?)/) ||
    q.match(/\$\s*(\d+(?:\.\d{1,2})?)/) ||
    q.match(/(\d+(?:\.\d{1,2})?)\s*(?:dollars|bucks|usd)/);
  if (b) budgetCents = Math.round(parseFloat(b[1]) * 100);

  let spot: string | null = null;
  for (const [name, re] of LOCATION_ALIASES) {
    if (re.test(q) || q.includes(name.toLowerCase())) {
      spot = name;
      break;
    }
  }

  const dietary: string[] = [];
  if (/\bvegan\b/.test(q)) dietary.push("vegan");
  else if (/\b(vegetarian|veggie|veg)\b/.test(q)) dietary.push("vegetarian");
  if (/\bhalal\b/.test(q)) dietary.push("halal");

  const wantsSpicy = /\b(spicy|spice|hot|fire|fiery|heat|kick|chili|tingly)\b/.test(q);
  const wantsCheap = /\b(cheap|cheapest|budget|broke|save|savings|deal)\b/.test(q);
  const inAHurry = /\b(fast|quick|asap|hurry|soon|now|starving)\b/.test(q);

  const keywords = new Set<string>();
  const stripped = q
    .replace(/\b(main library|library steps|founders hall lobby|founders hall|founders?|student center plaza|student center|student centre|west dorm gate|west dorm|dorm gate|west gate)\b/g, " ")
    .replace(/[^a-z0-9'\s]/g, " ");
  for (const tok of stripped.split(/\s+/)) {
    if (!tok || tok.length < 3 || STOP.has(tok) || /^\d/.test(tok)) continue;
    if (["spicy", "spice", "hot", "fire", "fiery", "heat", "kick", "chili", "tingly", "vegan", "vegetarian", "veggie", "cheap", "cheapest", "fast", "quick", "asap", "hurry", "soon", "starving"].includes(tok)) continue;
    if (spot && LOCATION_ALIASES.some(([, re]) => re.test(tok))) continue;
    (SYNONYMS[tok] ?? [tok]).forEach((k) => keywords.add(k));
  }

  return { budgetCents, spot, keywords: [...keywords], wantsSpicy, dietary, wantsCheap, inAHurry };
}

function toRec(pool: PoolState, itemId: string, score: number, reasons: string[]): Recommendation {
  const item = pool.menu.find((i) => i.id === itemId)!;
  const est = estimateJoin(pool.fees, item.priceCents, pool.memberCount);
  const tipCents = tipFor(item.priceCents, DEFAULT_TIP_PCT);
  return {
    poolId: pool.id,
    code: pool.code,
    restaurant: pool.restaurant,
    emoji: pool.emoji,
    cuisine: pool.cuisine,
    pickupSpot: pool.pickupSpot,
    secondsLeft: pool.secondsLeft,
    memberCount: pool.memberCount,
    itemId,
    itemName: item.name,
    itemCents: item.priceCents,
    spice: item.spice,
    tipCents,
    yourFeesCents: est.pooled.extras,
    soloFeesCents: est.solo.extras,
    savedCents: est.saved.extras,
    taxSavedCents: est.saved.tax,
    estTotalCents: est.pooled.total + tipCents,
    score: Math.round(score * 10) / 10,
    reasons,
    matched: true,
    withinBudget: true,
  };
}

/** Scores every dish in every joinable pool against the parsed intent. Highest first. */
export function rankPools(pools: PoolState[], intent: Intent): Recommendation[] {
  const out: Recommendation[] = [];
  for (const pool of pools) {
    if (pool.status !== "OPEN" || pool.secondsLeft < 120 || pool.memberCount >= pool.maxMembers) continue;
    for (const item of pool.menu) {
      const reasons: string[] = [];
      let score = 0;

      // Dietary filters are hard constraints.
      const tags = new Set(item.tags);
      if (intent.dietary.includes("vegan") && !tags.has("vegan")) continue;
      if (intent.dietary.includes("vegetarian") && !(tags.has("vegetarian") || tags.has("vegan"))) continue;
      if (intent.dietary.includes("halal") && !(tags.has("halal") || pool.cuisine === "Halal")) continue;
      if (intent.dietary.length) reasons.push(`${intent.dietary.join("/")}-friendly`);

      // Keyword relevance.
      const hay = {
        name: item.name.toLowerCase(),
        desc: item.description.toLowerCase(),
        rest: `${pool.restaurant} ${pool.cuisine}`.toLowerCase(),
      };
      let hits = 0;
      for (const k of intent.keywords) {
        if (tags.has(k)) hits += 3;
        else if (hay.name.includes(k)) hits += 2.5;
        else if (hay.rest.includes(k)) hits += 2;
        else if (hay.desc.includes(k)) hits += 1;
      }
      const matched = intent.keywords.length === 0 || hits > 0;
      if (hits > 0) {
        score += hits * 10;
        reasons.push("matches your craving");
      } else if (intent.keywords.length) {
        score -= 12; // asked for something specific and this isn't it
      }

      // Heat.
      if (intent.wantsSpicy) {
        if (item.spice >= 2) {
          score += 14 + item.spice * 4;
          reasons.push(`spicy (${item.spice}/3)`);
        } else score -= 14;
      }

      // Budget: all-in = dish + sales tax + pooled fees + a standard 15% rider tip.
      const rec = toRec(pool, item.id, 0, []);
      const withinBudget = intent.budgetCents == null || rec.estTotalCents <= intent.budgetCents;
      if (intent.budgetCents != null) {
        if (withinBudget) {
          score += 22 + Math.min(10, (intent.budgetCents - rec.estTotalCents) / 50);
          reasons.push(`${money(rec.estTotalCents)} all-in, under your ${money(intent.budgetCents)}`);
        } else {
          score -= 60 + (rec.estTotalCents - intent.budgetCents) / 20;
        }
      }
      if (intent.wantsCheap) score += Math.max(0, 25 - rec.estTotalCents / 100);

      // Location.
      if (intent.spot) {
        if (pool.pickupSpot === intent.spot) {
          score += 28;
          reasons.push(`pickup at ${pool.pickupSpot}`);
        } else score -= 10;
      }

      // Pool quality: savings, social proof, timing.
      score += rec.savedCents / 40;
      score += Math.min(6, pool.memberCount * 1.2);
      if (intent.inAHurry) score += Math.max(0, 12 - pool.secondsLeft / 150);
      if (pool.secondsLeft < 300) reasons.push("closing soon");

      out.push({ ...rec, score: Math.round(score * 10) / 10, reasons: [...new Set(reasons)], matched, withinBudget });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

/** One best dish per pool, best pool first. */
function topPerPool(ranked: Recommendation[]): Recommendation[] {
  const seen = new Set<string>();
  return ranked.filter((r) => (seen.has(r.poolId) ? false : (seen.add(r.poolId), true)));
}

function narrate(best: Recommendation, intent: Intent, alts: Recommendation[]): string {
  const mins = Math.max(1, Math.round(best.secondsLeft / 60));
  const parts: string[] = [];
  parts.push(
    `Best deal right now: **${best.itemName}** from ${best.restaurant}, picked up at **${best.pickupSpot}**.`,
  );
  const why: string[] = [];
  if (intent.wantsSpicy && best.spice >= 2) why.push(`it brings real heat (${best.spice}/3)`);
  if (intent.budgetCents != null && !best.withinBudget) why.push(`nothing fits under ${money(intent.budgetCents)} right now — this is the closest at ${money(best.estTotalCents)} all-in`);
  else if (intent.budgetCents != null) why.push(`it lands at ${money(best.estTotalCents)} all-in (dish + tax + fees + a ${money(best.tipCents)} rider tip), under your ${money(intent.budgetCents)} budget`);
  if (intent.dietary.length) why.push(`it's ${intent.dietary.join("/")}-friendly`);
  if (intent.wantsCheap) why.push(`it's one of the cheapest all-in options open right now`);
  if (intent.spot && best.pickupSpot === intent.spot) why.push(`the drop spot is exactly where you asked`);
  else if (intent.spot) why.push(`nothing matching is open at ${intent.spot} right now, so this is the closest good fit`);
  if (!why.length) why.push(`it has the best mix of price and savings on campus right now`);
  parts.push(`Why: ${why.join("; ")}.`);
  parts.push(
    `${best.memberCount} student${best.memberCount === 1 ? " is" : "s are"} already in and the pool closes in ${mins} min. Fees and the tax on them would be ${money(best.yourFeesCents)} instead of ${money(best.soloFeesCents)} solo — you keep ${money(best.savedCents)}${best.taxSavedCents > 0 ? `, ${money(best.taxSavedCents)} of it tax` : ""}.`,
  );
  if (alts.length) parts.push(`Runner-up: ${alts[0].itemName} at ${alts[0].restaurant} (${money(alts[0].estTotalCents)} all-in).`);
  return parts.join(" ");
}

function describeIntent(i: Intent): string {
  const bits: string[] = [];
  if (i.keywords.length) bits.push(`craving: ${i.keywords.join(", ")}`);
  if (i.wantsSpicy) bits.push("spicy");
  if (i.dietary.length) bits.push(i.dietary.join(" + "));
  if (i.budgetCents != null) bits.push(`budget ≤ ${money(i.budgetCents)}`);
  if (i.spot) bits.push(`near ${i.spot}`);
  if (i.wantsCheap) bits.push("cheapest");
  if (i.inAHurry) bits.push("in a hurry");
  return bits.length ? bits.join(" · ") : "no strong preference — optimizing for savings";
}

/* ------------------------- optional LLM upgrade ------------------------- */

async function callLLM(provider: "anthropic" | "openai", system: string, user: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12_000);
  try {
    if (provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal: ctrl.signal,
        headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
          max_tokens: 500,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });
      if (!res.ok) throw new Error(`Anthropic ${res.status}`);
      const data = (await res.json()) as { content?: { type: string; text?: string }[] };
      return data.content?.find((c) => c.type === "text")?.text ?? "";
    }
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? "";
  } finally {
    clearTimeout(timer);
  }
}

async function llmPick(provider: "anthropic" | "openai", query: string, pools: PoolState[]): Promise<{ poolId: string; itemId: string; reply: string } | null> {
  const open = pools.filter((p) => p.status === "OPEN" && p.memberCount < p.maxMembers && p.secondsLeft >= 120);
  const catalog = open.map((p) => ({
    poolId: p.id,
    restaurant: p.restaurant,
    pickupSpot: p.pickupSpot,
    minutesLeft: Math.round(p.secondsLeft / 60),
    studentsIn: p.memberCount,
    estFeesAndFeeTaxIfYouJoin: money(p.estimate.yourFeesCents),
    soloFeesAndFeeTax: money(p.estimate.soloFeesCents),
    menu: p.menu.map((i) => ({ itemId: i.id, name: i.name, price: money(i.priceCents), spice: i.spice, tags: i.tags })),
  }));
  const system =
    "You are DropPool's campus food concierge. Pick the single best pool+dish for the student from the live pools provided. " +
    "Budgets are all-in (dish + sales tax + pooled fees + a standard 15% rider tip). Respond with ONLY compact JSON: " +
    '{"poolId": string, "itemId": string, "reply": string}. "reply" is 2-3 friendly sentences (max 70 words) explaining the deal. Never invent pools or items.';
  const text = await callLLM(provider, system, `Student request: ${query}\n\nLive pools:\n${JSON.stringify(catalog)}`);
  const json = text.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return null;
  const parsed = JSON.parse(json) as { poolId?: string; itemId?: string; reply?: string };
  const pool = open.find((p) => p.id === parsed.poolId);
  if (!pool || !pool.menu.some((i) => i.id === parsed.itemId) || !parsed.reply) return null;
  return { poolId: pool.id, itemId: parsed.itemId!, reply: parsed.reply };
}

/* ----------------------------- entry point ----------------------------- */

export async function askConcierge(rawQuery: string): Promise<ConciergeResult> {
  const query = rawQuery.trim().slice(0, 300);
  const intent = parseIntent(query);
  const pools = await listActivePools();
  const open = pools.filter((p) => p.status === "OPEN");
  const steps = [
    `Understood your request → ${describeIntent(intent)}`,
    `Scanned ${pools.length} live pools in the database (${open.length} still open to join)`,
  ];

  let ranked = rankPools(pools, intent);
  const scored = ranked.length;
  // Prefer dishes that really match the craving, and (when a budget is given) fit under it.
  const onTopic = ranked.filter((r) => r.matched);
  if (intent.keywords.length && onTopic.length) ranked = onTopic;
  const inBudget = ranked.filter((r) => r.withinBudget);
  if (intent.budgetCents != null && inBudget.length) ranked = inBudget;
  const perPool = topPerPool(ranked);
  steps.push(`Scored ${scored} dishes on taste match, budget, pickup distance and fee savings`);

  if (!perPool.length) {
    steps.push("No open pool has enough time left");
    return {
      mode: "local",
      query,
      intent,
      steps,
      reply: "I couldn't find an open pool with time left to join. Start a fresh pool and I'll watch it for you!",
      recommendation: null,
      alternatives: [],
    };
  }

  let best = perPool[0];
  let reply = narrate(best, intent, perPool.slice(1));
  let mode: ConciergeResult["mode"] = "local";

  const provider = process.env.ANTHROPIC_API_KEY ? "anthropic" : process.env.OPENAI_API_KEY ? "openai" : null;
  if (provider) {
    try {
      const pick = await llmPick(provider, query, pools);
      if (pick) {
        const found = ranked.find((r) => r.poolId === pick.poolId && r.itemId === pick.itemId);
        if (found) {
          best = found;
          reply = pick.reply;
          mode = provider;
          steps.push(`Asked ${provider === "anthropic" ? "Claude" : "ChatGPT"} to pick the final deal from the live pool data`);
        }
      } else steps.push("LLM answer wasn't usable — used the built-in matcher instead");
    } catch {
      steps.push("LLM unreachable — used the built-in offline matcher instead");
    }
  } else {
    steps.push("No API key set — ran the built-in offline matcher (works on stage with no Wi-Fi)");
  }

  const alternatives = perPool.filter((r) => r.poolId !== best.poolId).slice(0, 2);
  steps.push(`Best deal: ${best.itemName} · ${best.restaurant}`);
  return { mode, query, intent, steps, reply, recommendation: best, alternatives };
}

export { PICKUP_SPOTS };

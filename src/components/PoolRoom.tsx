"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, BadgeCheck, Bot, Check, CheckCircle2, ChevronRight, Copy, Flame, FlaskConical, HandCoins,
  Loader2, MapPin, PartyPopper, ShoppingBag, Sparkles, Ticket, Truck, UserPlus, Users, Zap,
} from "lucide-react";
import { api, fmtClock, meKey, NAME_KEY, pingRefresh, store, usePolling, useSecondsUntil } from "@/lib/client";
import { MICRO_TIPS, SOLO_TYPICAL_TIP, TIP_GOAL_RANGE, bpOf, money, newJoinerShare, soloFees } from "@/lib/pricing";
import type { MemberDTO, PoolState } from "@/lib/types";
import { CountdownRing } from "./Countdown";
import Crewmate from "./Crewmate";

const tipLabel = (c: number) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;

export default function PoolRoom({ idOrCode }: { idOrCode: string }) {
  const router = useRouter();
  const [pool, setPool] = useState<PoolState | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "dispatch" | "dissolve" | "sim">(null);
  const [actionErr, setActionErr] = useState("");
  const [dissolvedHere, setDissolvedHere] = useState(false);
  const [toast, setToast] = useState("");
  const poolId = pool?.id;

  usePolling(async () => {
    try {
      const { pool: p } = await api<{ pool: PoolState }>(`/api/pools/${encodeURIComponent(idOrCode)}`);
      setPool(p);
      setMissing(null);
    } catch (e) {
      setMissing(e instanceof Error ? e.message : "Pool not found");
    }
  }, 3000, [idOrCode]);

  useEffect(() => {
    if (poolId) setMeId(store.get(meKey(poolId)));
  }, [poolId]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const me = pool?.members.find((m) => m.id === meId) ?? null;

  const advance = async (kind: "dispatch" | "dissolve") => {
    if (!pool) return;
    setBusy(kind);
    setActionErr("");
    try {
      const { pool: p } = await api<{ pool: PoolState }>(`/api/pools/${pool.id}/advance`, { json: {} });
      setPool(p);
      if (kind === "dissolve") setDissolvedHere(true);
      pingRefresh();
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Couldn't advance the pool");
    } finally {
      setBusy(null);
    }
  };

  const simulate = async () => {
    if (!pool) return;
    setBusy("sim");
    setActionErr("");
    const names = ["Ava", "Noah", "Liam", "Mia", "Eli", "Zoe", "Kai", "Ivy", "Leo", "Ruby", "Finn", "Nora"];
    const taken = new Set(pool.members.map((m) => m.name.toLowerCase()));
    const name = names.find((n) => !taken.has(n.toLowerCase())) ?? `Guest${pool.members.length + 1}`;
    const item = pool.menu[Math.floor(Math.random() * pool.menu.length)];
    const tip = MICRO_TIPS[Math.floor(Math.random() * MICRO_TIPS.length)];
    try {
      await api(`/api/pools/${pool.id}/join`, { json: { name, menuItemId: item.id, tipCents: tip } });
      const { pool: p } = await api<{ pool: PoolState }>(`/api/pools/${pool.id}`);
      setPool(p);
      flash(`${name} just joined with ${item.name}`);
      pingRefresh();
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Couldn't add a classmate");
    } finally {
      setBusy(null);
    }
  };

  if (missing && !pool) {
    return (
      <div className="card mx-auto mt-10 flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
        <div className="text-5xl">🛰️</div>
        <h1 className="text-xl font-black text-white">Room not found</h1>
        <p className="text-sm text-slate-400">{missing}</p>
        <Link href="/" className="btn-primary mt-2">Back to the lobby</Link>
      </div>
    );
  }

  if (!pool) {
    return (
      <div className="space-y-5">
        <div className="card h-48 animate-pulse" />
        <div className="grid gap-5 lg:grid-cols-3"><div className="card h-96 animate-pulse lg:col-span-2" /><div className="card h-96 animate-pulse" /></div>
      </div>
    );
  }

  if (pool.status === "DISSOLVED") {
    return <Dissolved pool={pool} autoReturn={dissolvedHere} onBack={() => router.push("/")} />;
  }

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"><ArrowLeft size={15} /> All pools</Link>

      <RoomHero pool={pool} />
      <PhaseTracker pool={pool} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Crew pool={pool} meId={meId} />
          <SplitPanel pool={pool} />
        </div>
        <div className="order-first space-y-6 lg:order-none">
          {pool.status === "DELIVERING" && <PickupPass pool={pool} me={me} />}
          {pool.status === "OPEN" && !me && (
            <JoinPanel
              pool={pool}
              onJoined={(m, p) => {
                store.set(meKey(p.id), m.id);
                setMeId(m.id);
                setPool(p);
                flash("You're in! Your fees just dropped for everyone.");
                pingRefresh();
              }}
            />
          )}
          {pool.status === "OPEN" && me && <Receipt pool={pool} me={me} />}
          {pool.status === "DELIVERING" && me && <Receipt pool={pool} me={me} />}
        </div>
      </div>

      {toast && (
        <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 animate-pop rounded-full border border-mint/40 bg-ink-800 px-5 py-2.5 text-sm font-semibold text-mint shadow-2xl">
          <Sparkles size={14} className="mr-2 inline" />{toast}
        </div>
      )}

      <DemoBar pool={pool} busy={busy} err={actionErr} onDispatch={() => advance("dispatch")} onDissolve={() => advance("dissolve")} onSimulate={simulate} />
    </div>
  );
}

/* ----------------------------- Hero ----------------------------- */

function RoomHero({ pool }: { pool: PoolState }) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const delivering = pool.status === "DELIVERING";
  const copy = async (what: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? pool.code : `${location.origin}/pool/${pool.code}`);
      setCopied(what);
      setTimeout(() => setCopied(null), 1400);
    } catch { /* clipboard blocked */ }
  };
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-ink-800/80 p-5 sm:p-7" style={{ boxShadow: `0 30px 80px -40px ${pool.accent}` }}>
      <div className="pointer-events-none absolute -left-10 -top-16 h-64 w-64 rounded-full opacity-25 blur-3xl" style={{ background: pool.accent }} />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-4">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 place-items-center rounded-2xl text-3xl" style={{ background: `${pool.accent}26`, border: `1px solid ${pool.accent}66` }}>{pool.emoji}</div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black leading-tight text-white sm:text-3xl">{pool.restaurant}</h1>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${delivering ? "bg-sky-400/20 text-sky-200" : "bg-mint/20 text-mint"}`}>
                  {delivering ? "Out for delivery" : "Open to join"}
                </span>
              </div>
              <p className="text-sm text-slate-400">{pool.cuisine} · {pool.blurb}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-stretch gap-3">
            <div className="rounded-2xl border border-white/10 bg-ink-900/70 px-4 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Room code</div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-3xl font-black tracking-[0.25em] text-white">{pool.code}</span>
                <button onClick={() => copy("code")} aria-label="Copy room code" className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white">
                  {copied === "code" ? <Check size={16} className="text-mint" /> : <Copy size={16} />}
                </button>
              </div>
            </div>
            <div className="min-w-[14rem] flex-1 rounded-2xl border border-white/10 bg-ink-900/70 px-4 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Campus pickup pin</div>
              <div className="mt-0.5 flex items-center gap-2 font-bold text-white"><MapPin size={16} className="text-drop-400" />{pool.pickupSpot}</div>
              <div className="text-xs text-slate-400">{pool.pickupHint}</div>
            </div>
          </div>
          <button onClick={() => copy("link")} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white">
            {copied === "link" ? <><Check size={13} className="text-mint" /> Invite link copied</> : <><Copy size={13} /> Copy invite link</>}
          </button>
        </div>

        <div className="flex items-center justify-center md:pr-2">
          {delivering ? (
            <CountdownRing target={pool.deliveryEta} serverNow={pool.serverNow} label="arrives in" accent="#38bdf8" done="HERE!" />
          ) : (
            <CountdownRing target={pool.joinDeadline} serverNow={pool.serverNow} label="to join & buy" accent="#7c5cff" done="00:00" />
          )}
        </div>
      </div>
    </section>
  );
}

function PhaseTracker({ pool }: { pool: PoolState }) {
  const step = pool.status === "OPEN" ? 0 : pool.status === "DELIVERING" ? 1 : 2;
  const steps = [
    { icon: ShoppingBag, t: "Join & buy", d: "30-min window" },
    { icon: Truck, t: "Express delivery", d: "30 min to one pin" },
    { icon: PartyPopper, t: "Group dissolves", d: "Room disappears" },
  ];
  return (
    <ol className="grid grid-cols-3 gap-2 sm:gap-3">
      {steps.map((s, i) => {
        const Icon = s.icon;
        const done = i < step;
        const active = i === step;
        return (
          <li key={s.t} className={`flex items-center gap-2.5 rounded-2xl border p-3 transition ${active ? "border-drop/60 bg-drop/15" : done ? "border-mint/30 bg-mint/10" : "border-white/10 bg-white/[0.03]"}`}>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${active ? "bg-drop text-white" : done ? "bg-mint text-ink-950" : "bg-white/10 text-slate-400"}`}>
              {done ? <Check size={16} /> : <Icon size={16} />}
            </span>
            <span className="min-w-0 leading-tight">
              <span className={`block truncate text-xs font-bold sm:text-sm ${active || done ? "text-white" : "text-slate-400"}`}>{s.t}</span>
              <span className="hidden text-[11px] text-slate-500 sm:block">{s.d}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ----------------------------- Crew ----------------------------- */

function Crew({ pool, meId }: { pool: PoolState; meId: string | null }) {
  const slots = Math.min(pool.maxMembers, Math.max(6, pool.memberCount + (pool.status === "OPEN" ? 1 : 0)));
  const empty = pool.status === "OPEN" ? Math.max(0, slots - pool.memberCount) : 0;
  const seen = useRef<Set<string> | null>(null);
  const fresh = new Set<string>();
  if (seen.current) pool.members.forEach((m) => !seen.current!.has(m.id) && fresh.add(m.id));
  useEffect(() => {
    seen.current = new Set(pool.members.map((m) => m.id));
  });

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white"><Users size={18} className="text-drop-400" /> The Crew <span className="tabular rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-slate-300">{pool.memberCount}/{pool.maxMembers}</span></h2>
        <span className="text-xs text-slate-500">{pool.status === "OPEN" ? "Waiting for more students…" : "Locked in"}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {pool.members.map((m) => (
          <div key={m.id} className={`relative rounded-2xl border p-3.5 text-center transition ${m.id === meId ? "border-mint/60 bg-mint/10" : "border-white/10 bg-ink-900/60"} ${fresh.has(m.id) ? "animate-pop" : ""}`}>
            {m.id === meId && <span className="absolute right-2 top-2 rounded-full bg-mint px-2 py-0.5 text-[10px] font-black uppercase text-ink-950">You</span>}
            {m.viaAgent && m.id !== meId && <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-drop/30 px-1.5 py-0.5 text-[10px] font-bold text-drop-400"><Bot size={10} />AI</span>}
            <Crewmate name={m.name} size={58} className="mx-auto animate-floaty" />
            <div className="mt-1 truncate text-sm font-bold text-white">{m.name}</div>
            <div className="mt-0.5 line-clamp-2 min-h-[2rem] text-xs leading-snug text-slate-400">{m.itemName}</div>
            <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px]">
              <span className="rounded-full bg-sun/15 px-2 py-0.5 font-bold text-sun">{tipLabel(m.tipCents)} tip</span>
              <span className="tabular rounded-full bg-white/10 px-2 py-0.5 font-semibold text-slate-300">fees {money(m.pooledFeesCents)}</span>
            </div>
          </div>
        ))}
        {Array.from({ length: empty }).map((_, i) => (
          <div key={`e${i}`} className="grid min-h-[10rem] place-items-center rounded-2xl border border-dashed border-white/15 p-3 text-center text-xs text-slate-500">
            <div>
              <UserPlus size={22} className="mx-auto mb-1.5 opacity-60" />
              Open seat<br />share code <span className="font-mono text-slate-300">{pool.code}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------- Split panel ----------------------------- */

function SplitPanel({ pool }: { pool: PoolState }) {
  const t = pool.totals;
  const goalMax = TIP_GOAL_RANGE[1];
  const tipPct = Math.min(100, (t.riderTipCents / goalMax) * 100);
  const avg = pool.memberCount ? Math.round(t.pooledFeesCents / pool.memberCount) : 0;
  return (
    <section className="card p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white"><ShoppingBag size={18} className="text-drop-400" /> Group Cart &amp; Live Fee Split</h2>
      {pool.cart.length === 0 ? (
        <p className="rounded-xl bg-white/[0.04] p-4 text-sm text-slate-400">Nobody has picked a dish yet. Be the first — fees shrink with every student who joins.</p>
      ) : (
        <div className="space-y-5">
          <ul className="divide-y divide-white/5 rounded-xl border border-white/10 bg-ink-900/50">
            {pool.cart.map((l) => (
              <li key={l.itemId} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold text-white"><span className="mr-1.5 rounded bg-white/10 px-1.5 py-0.5 text-xs text-slate-300">{l.qty}×</span>{l.name}</div>
                  <div className="truncate text-xs text-slate-500">{l.who.join(", ")}</div>
                </div>
                <div className="tabular shrink-0 font-semibold text-slate-200">{money(l.lineCents)}</div>
              </li>
            ))}
          </ul>

          <dl className="tabular space-y-2 text-sm">
            <Row k="Food subtotal" v={money(t.subtotalCents)} />
            <Row k={`One group delivery fee (split ${pool.memberCount} ways)`} v={money(t.groupDeliveryFeeCents)} />
            <Row k="Pooled service fees" v={money(t.serviceFeesCents)} />
            <div className="my-1 border-t border-white/10" />
            <Row k="Everyone's fees, pooled" v={money(t.pooledFeesCents)} strong />
            <Row k="…if all ordered solo" v={money(t.soloFeesCents)} muted strike />
            <div className="flex items-center justify-between rounded-xl bg-mint/10 px-3.5 py-2.5 text-mint">
              <span className="flex items-center gap-2 font-semibold"><Zap size={15} /> Students save together</span>
              <span className="text-lg font-black">{money(t.savedCents)}</span>
            </div>
            {pool.memberCount > 0 && <p className="text-right text-xs text-slate-500">≈ {money(avg)} in fees per student</p>}
          </dl>

          <div className="rounded-2xl border border-mint/30 bg-gradient-to-br from-mint/15 to-transparent p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-mint"><HandCoins size={15} /> Pooled rider tip</div>
                <div className="mt-1 tabular text-3xl font-black text-white">{money(t.riderTipCents)}</div>
              </div>
              <p className="max-w-[11rem] text-right text-xs text-slate-300">Each student tips just <b className="text-white">$1–$2</b>. Together the rider gets a tip worth chasing.</p>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-mint to-sun transition-all duration-700" style={{ width: `${tipPct}%` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-slate-400"><span>$0</span><span>Goal: {money(TIP_GOAL_RANGE[0])}–{money(TIP_GOAL_RANGE[1])}</span></div>
          </div>
        </div>
      )}
    </section>
  );
}

const Row = ({ k, v, strong, muted, strike }: { k: string; v: string; strong?: boolean; muted?: boolean; strike?: boolean }) => (
  <div className={`flex items-center justify-between gap-3 ${muted ? "text-slate-500" : strong ? "font-bold text-white" : "text-slate-300"}`}>
    <dt>{k}</dt>
    <dd className={strike ? "line-through decoration-rose-400/70" : ""}>{v}</dd>
  </div>
);

/* ----------------------------- Join panel ----------------------------- */

function JoinPanel({ pool, onJoined }: { pool: PoolState; onJoined: (m: MemberDTO, p: PoolState) => void }) {
  const [name, setName] = useState("");
  const [itemId, setItemId] = useState(pool.menu[0]?.id ?? "");
  const [tip, setTip] = useState<number>(150);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const secondsLeft = useSecondsUntil(pool.joinDeadline, pool.serverNow);

  useEffect(() => setName(store.get(NAME_KEY) ?? ""), []);

  const item = pool.menu.find((i) => i.id === itemId);
  const cmp = useMemo(() => {
    if (!item) return null;
    const cfg = pool.fees;
    const solo = soloFees(cfg, item.priceCents);
    const share = newJoinerShare(cfg.groupDeliveryFee, pool.memberCount);
    const service = bpOf(item.priceCents, cfg.pooledServiceRateBp);
    const pooledFees = share + service;
    const soloTotal = item.priceCents + solo.total + SOLO_TYPICAL_TIP;
    const poolTotal = item.priceCents + pooledFees + tip;
    return { solo, share, service, pooledFees, soloTotal, poolTotal, save: soloTotal - poolTotal, n: pool.memberCount + 1 };
  }, [item, pool.fees, pool.memberCount, tip]);

  const full = pool.memberCount >= pool.maxMembers;
  const closed = secondsLeft === 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    const n = name.trim();
    if (n.length < 2) return setErr("Enter your name (at least 2 characters).");
    setBusy(true);
    setErr("");
    try {
      const res = await api<{ pool: PoolState; member: MemberDTO }>(`/api/pools/${pool.id}/join`, { json: { name: n, menuItemId: item.id, tipCents: tip } });
      store.set(NAME_KEY, n);
      onJoined(res.member, res.pool);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't join the pool");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card overflow-hidden">
      <div className="border-b border-white/10 bg-drop/15 px-5 py-4">
        <h2 className="flex items-center gap-2 text-lg font-black text-white"><ShoppingBag size={18} /> Pick your dish</h2>
        <p className="text-xs text-slate-300">Join before the timer hits zero — <span className="tabular font-bold text-white">{fmtClock(secondsLeft)}</span> left.</p>
      </div>

      <div className="space-y-5 p-5">
        <div>
          <label className="label" htmlFor="name">Your name</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="e.g. Sam" className="input" autoComplete="given-name" />
        </div>

        <fieldset>
          <legend className="label">Dish</legend>
          <div className="scroll-thin max-h-72 space-y-2 overflow-y-auto pr-1">
            {pool.menu.map((i) => (
              <label key={i.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${itemId === i.id ? "border-drop bg-drop/15" : "border-white/10 bg-ink-900/60 hover:border-white/25"}`}>
                <input type="radio" name="dish" value={i.id} checked={itemId === i.id} onChange={() => setItemId(i.id)} className="mt-1 accent-[#7c5cff]" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold leading-snug text-white">{i.name}</span>
                    <span className="tabular shrink-0 text-sm font-bold text-white">{money(i.priceCents)}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-400">{i.description}</span>
                  {i.spice > 0 && (
                    <span className="mt-1 inline-flex items-center gap-0.5 text-orange-400" title={`Spice ${i.spice}/3`}>
                      {Array.from({ length: i.spice }).map((_, k) => (<Flame key={k} size={12} fill="currentColor" />))}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Rider micro-tip</legend>
          <div className="grid grid-cols-3 gap-2">
            {MICRO_TIPS.map((t) => (
              <button type="button" key={t} onClick={() => setTip(t)} className={`rounded-xl border py-2.5 text-sm font-black transition ${tip === t ? "border-mint bg-mint/20 text-mint" : "border-white/10 bg-ink-900 text-slate-300 hover:border-white/30"}`}>{tipLabel(t)}</button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">Everyone&apos;s micro-tips pool into one big tip for the rider.</p>
        </fieldset>

        {cmp && item && (
          <div className="overflow-hidden rounded-xl border border-white/10">
            <div className="grid grid-cols-[1fr_auto_auto] bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <span>Price check</span><span className="w-20 text-right">Solo</span><span className="w-24 text-right text-mint">DropPool</span>
            </div>
            <div className="tabular divide-y divide-white/5 text-xs">
              <Cmp k="Dish" a={money(item.priceCents)} b={money(item.priceCents)} />
              <Cmp k="Delivery fee" a={money(cmp.solo.delivery)} b={money(cmp.share)} hint={`1 fee ÷ ${cmp.n}`} />
              <Cmp k="Service fee" a={money(cmp.solo.service)} b={money(cmp.service)} />
              <Cmp k="Small-order fee" a={money(cmp.solo.smallOrder)} b={money(0)} />
              <Cmp k="Rider tip" a={money(SOLO_TYPICAL_TIP)} b={money(tip)} />
              <div className="grid grid-cols-[1fr_auto_auto] items-center bg-white/[0.04] px-3 py-2.5 text-sm font-black">
                <span className="text-white">You pay</span>
                <span className="w-20 text-right text-slate-500 line-through decoration-rose-400/70">{money(cmp.soloTotal)}</span>
                <span className="w-24 text-right text-white">{money(cmp.poolTotal)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between bg-mint/10 px-3 py-2.5 text-sm font-bold text-mint">
              <span className="flex items-center gap-1.5"><Zap size={14} /> You save</span><span className="tabular">{money(Math.max(0, cmp.save))}</span>
            </div>
          </div>
        )}
        <p className="text-[11px] leading-snug text-slate-500">Priced for {cmp?.n ?? pool.memberCount + 1} students. Delivery fees keep shrinking as more students join.</p>

        {err && <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{err}</p>}

        <button type="submit" disabled={busy || full || closed || !item} className="btn-primary w-full py-3.5 text-base">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
          {full ? "Pool is full" : closed ? "Window closed" : `Join & Purchase${cmp ? ` · ${money(cmp.poolTotal)}` : ""}`}
        </button>
        <p className="text-center text-[11px] text-slate-500">Demo checkout — no card is charged.</p>
      </div>
    </form>
  );
}

const Cmp = ({ k, a, b, hint }: { k: string; a: string; b: string; hint?: string }) => (
  <div className="grid grid-cols-[1fr_auto_auto] items-center px-3 py-2 text-slate-300">
    <span>{k}{hint && <span className="ml-1.5 text-[10px] text-slate-500">({hint})</span>}</span>
    <span className="w-20 text-right text-slate-500">{a}</span>
    <span className="w-24 text-right font-semibold text-slate-100">{b}</span>
  </div>
);

/* ----------------------------- Receipt & pass ----------------------------- */

function Receipt({ pool, me }: { pool: PoolState; me: MemberDTO }) {
  return (
    <section className="card overflow-hidden border-mint/30">
      <div className="flex items-center gap-3 border-b border-white/10 bg-mint/10 px-5 py-4">
        <CheckCircle2 className="text-mint" size={22} />
        <div>
          <h2 className="font-black text-white">You&apos;re in, {me.name}!</h2>
          <p className="text-xs text-slate-300">{pool.status === "OPEN" ? "Your seat is locked. Fees keep dropping as friends join." : "Your order is on the way."}</p>
        </div>
      </div>
      <dl className="tabular space-y-2 p-5 text-sm">
        <Row k={me.itemName} v={money(me.itemCents)} />
        <Row k="Your share of fees" v={money(me.pooledFeesCents)} />
        <Row k="Rider micro-tip" v={money(me.tipCents)} />
        <div className="border-t border-white/10 pt-2"><Row k="Total" v={money(me.totalCents)} strong /></div>
        <div className="flex items-center justify-between rounded-lg bg-mint/10 px-3 py-2 text-mint"><span className="font-semibold">Saved vs. solo</span><span className="font-black">{money(me.savedCents)}</span></div>
      </dl>
    </section>
  );
}

function PickupPass({ pool, me }: { pool: PoolState; me: MemberDTO | null }) {
  const sec = useSecondsUntil(pool.deliveryEta, pool.serverNow);
  const total = 1800;
  const pct = Math.min(100, Math.max(4, ((total - sec) / total) * 100));
  const arrived = sec === 0;
  const digits = (pool.pickupCode ?? "----").split("");
  return (
    <section className="overflow-hidden rounded-2xl border border-sky-300/30 bg-ink-800/80">
      <div className="space-y-3 border-b border-white/10 bg-sky-400/10 px-5 py-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-black text-white"><Truck size={18} className="text-sky-300" /> {arrived ? "Your food has landed" : "Rider is on the way"}</h2>
          <span className="tabular text-sm font-bold text-sky-200">{arrived ? "Here!" : fmtClock(sec)}</span>
        </div>
        <div className="relative h-2.5 rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-mint transition-all duration-1000" style={{ width: `${pct}%` }} />
          <span className="absolute -top-2.5 -translate-x-1/2 text-xl transition-all duration-1000" style={{ left: `${pct}%` }}>🛵</span>
        </div>
        <div className="flex justify-between text-[11px] text-slate-400"><span>{pool.restaurant}</span><span>{pool.pickupSpot}</span></div>
      </div>

      {/* Ticket */}
      <div className="relative bg-white p-5 text-ink-900">
        <span className="absolute -left-3 top-0 h-6 w-6 -translate-y-1/2 rounded-full bg-ink-950" />
        <span className="absolute -right-3 top-0 h-6 w-6 -translate-y-1/2 rounded-full bg-ink-950" />
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.2em] text-slate-500"><span className="flex items-center gap-1.5"><Ticket size={13} /> DropPool pickup pass</span><span>{pool.code}</span></div>
        <div className="my-3 flex justify-center gap-2" aria-label={`Pickup code ${pool.pickupCode}`}>
          {digits.map((d, i) => (<span key={i} className="grid h-16 w-12 place-items-center rounded-xl bg-ink-900 font-mono text-4xl font-black text-white shadow-inner">{d}</span>))}
        </div>
        <p className="text-center text-sm font-semibold">{me ? <>Show this to the rider, <b>{me.name}</b></> : "Pool closed — delivery in progress"}</p>
        <p className="mt-0.5 text-center text-xs text-slate-500">{me ? `${me.itemName} · ` : ""}{pool.pickupSpot}</p>
      </div>
    </section>
  );
}

/* ----------------------------- Demo controls ----------------------------- */

function DemoBar({ pool, busy, err, onDispatch, onDissolve, onSimulate }: { pool: PoolState; busy: string | null; err: string; onDispatch: () => void; onDissolve: () => void; onSimulate: () => void }) {
  const open = pool.status === "OPEN";
  const delivering = pool.status === "DELIVERING";
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-amber-300/30 bg-ink-950/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 sm:px-6 sm:py-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2 text-amber-300 lg:w-52 lg:shrink-0">
          <FlaskConical size={16} />
          <div className="leading-tight">
            <div className="text-[11px] font-black uppercase tracking-[0.18em]">Hackathon demo controls</div>
            <div className="hidden text-[10px] text-slate-500 sm:block">Skips the 30-min waits for live demos</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1">
          <button onClick={onDispatch} disabled={!open || pool.memberCount === 0 || busy !== null} title={!open ? "Already dispatched" : pool.memberCount === 0 ? "Add a student first" : ""} className="btn col-span-2 flex-1 border border-amber-300/40 bg-amber-300/15 px-3 py-2 text-xs text-amber-100 hover:bg-amber-300/25 sm:py-2.5 sm:text-sm">
            {busy === "dispatch" ? <Loader2 size={16} className="animate-spin" /> : <Truck size={16} />}
            <span>Fast-Forward: Close 30m Window &amp; Dispatch (30m Delivery)</span>
          </button>
          <button onClick={onDissolve} disabled={!delivering || busy !== null} title={!delivering ? "Dispatch the pool first" : ""} className={`btn flex-1 border border-mint/40 bg-mint/15 px-3 py-2 text-xs text-mint hover:bg-mint/25 sm:py-2.5 sm:text-sm ${open ? "" : "col-span-2"}`}>
            {busy === "dissolve" ? <Loader2 size={16} className="animate-spin" /> : <BadgeCheck size={16} />}
            <span>Confirm Pickup &amp; Dissolve Group</span>
          </button>
          {open && (
            <button onClick={onSimulate} disabled={busy !== null || pool.memberCount >= pool.maxMembers} className="btn-ghost px-3 py-2 text-xs sm:py-2.5 sm:text-sm">
              {busy === "sim" ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />} <span>+ Simulated classmate</span>
            </button>
          )}
        </div>
      </div>
      {err && <p role="alert" className="border-t border-rose-400/20 bg-rose-500/10 px-4 py-1.5 text-center text-xs text-rose-200">{err}</p>}
    </div>
  );
}

/* ----------------------------- Dissolved ----------------------------- */

function Dissolved({ pool, autoReturn, onBack }: { pool: PoolState; autoReturn: boolean; onBack: () => void }) {
  const [left, setLeft] = useState(6);
  useEffect(() => {
    if (!autoReturn) return;
    const t = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(t);
  }, [autoReturn]);
  useEffect(() => {
    if (autoReturn && left <= 0) onBack();
  }, [autoReturn, left, onBack]);

  return (
    <div className="mx-auto max-w-lg pt-6">
      <div className="card relative overflow-hidden px-6 py-10 text-center animate-pop">
        <div className="pointer-events-none absolute left-1/2 top-24 -z-0 h-40 w-40 -translate-x-1/2 rounded-full bg-mint/30 blur-3xl" />
        <div className="relative mx-auto grid h-24 w-24 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full border-2 border-mint/40" />
          <span className="absolute inset-2 rounded-full border border-mint/30" />
          <span className="grid h-16 w-16 place-items-center rounded-full bg-mint text-ink-950 shadow-lg shadow-mint/40"><Check size={34} strokeWidth={3} /></span>
        </div>
        <h1 className="relative mt-6 text-3xl font-black text-white">Group Dissolved</h1>
        <p className="relative mt-2 text-sm text-slate-400">
          Everyone picked up at <b className="text-slate-200">{pool.pickupSpot}</b>. The {pool.restaurant} room <span className="font-mono text-slate-300">{pool.code}</span> has vanished from the lobby — no group chat to mute.
        </p>

        <div className="relative mt-6 grid grid-cols-3 gap-3">
          <Stat label="Students fed" value={String(pool.memberCount)} />
          <Stat label="Saved on fees" value={money(pool.totals.savedCents)} tone="text-mint" />
          <Stat label="Rider tip" value={money(pool.totals.riderTipCents)} tone="text-sun" />
        </div>

        <button onClick={onBack} className="btn-primary relative mt-7 w-full py-3">
          Back to the lobby {autoReturn && left > 0 && <span className="tabular opacity-70">({left})</span>} <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

const Stat = ({ label, value, tone = "text-white" }: { label: string; value: string; tone?: string }) => (
  <div className="rounded-2xl border border-white/10 bg-ink-900/60 px-2 py-3">
    <div className={`tabular text-xl font-black ${tone}`}>{value}</div>
    <div className="text-[11px] text-slate-500">{label}</div>
  </div>
);

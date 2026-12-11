"use client";

import { useCallback, useState } from "react";
import { Bot, Clock, Landmark, MapPin, RotateCcw, Sparkles, Truck, UtensilsCrossed } from "lucide-react";
import PoolCard from "@/components/PoolCard";
import { api, pingRefresh, usePolling } from "@/lib/client";
import { CUISINES, PICKUP_SPOTS } from "@/lib/catalog";
import type { PoolState } from "@/lib/types";

export default function Lobby() {
  const [spot, setSpot] = useState("all");
  const [cuisine, setCuisine] = useState("all");
  const [pools, setPools] = useState<PoolState[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (spot !== "all") qs.set("pickupSpot", spot);
      if (cuisine !== "all") qs.set("cuisine", cuisine);
      const data = await api<{ pools: PoolState[] }>(`/api/pools?${qs}`);
      setPools(data.pools);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load pools");
    }
  }, [spot, cuisine]);

  // Re-fetch immediately when a filter changes, then every 5s.
  const [tick, setTick] = useState(0);
  usePolling(load, 5000, [spot, cuisine, tick]);

  const resetDemo = async () => {
    setResetting(true);
    try {
      await api("/api/demo/reset", { method: "POST" });
      pingRefresh();
      setTick((t) => t + 1);
    } finally {
      setResetting(false);
    }
  };

  const open = pools?.filter((p) => p.status === "OPEN") ?? [];
  const delivering = pools?.filter((p) => p.status === "DELIVERING") ?? [];
  const filtered = spot !== "all" || cuisine !== "all";

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-drop/25 via-ink-800 to-ink-900 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-mint/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
            <Sparkles size={13} className="text-mint" /> Food pools that dissolve after dinner
          </span>
          <h1 className="mt-4 text-3xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl">
            One delivery fee.<br />
            <span className="bg-gradient-to-r from-drop-400 to-mint bg-clip-text text-transparent">Way less tax on it.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-slate-300">
            Join a food pool near campus. Everyone orders together and picks up at <b className="text-white">one pin</b>, so you split <b className="text-mint">one delivery fee</b> instead of paying your own — and pay <b className="text-mint">sales tax on a fraction of the fees</b>. Tipping the rider is optional.
          </p>
          <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
            {[
              { i: Clock, t: "30 min to join & buy", d: "Strict timer. Miss it, miss it." },
              { i: Landmark, t: "Fees + tax on fees, shrunk", d: "Tax on the food itself never changes." },
              { i: Bot, t: "Ask your AI", d: "Connect Claude or ChatGPT via MCP." },
            ].map(({ i: Icon, t, d }) => (
              <div key={t} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-ink-900/50 p-3.5">
                <Icon size={18} className="mt-0.5 shrink-0 text-drop-400" />
                <div>
                  <div className="font-semibold text-white">{t}</div>
                  <div className="text-xs text-slate-400">{d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400"><MapPin size={13} /> Pickup spot</span>
          <button className={`chip ${spot === "all" ? "chip-active" : ""}`} onClick={() => setSpot("all")}>All spots</button>
          {PICKUP_SPOTS.map((s) => (
            <button key={s.name} className={`chip ${spot === s.name ? "chip-active" : ""}`} onClick={() => setSpot(s.name)}>
              <span>{s.emoji}</span> {s.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400"><UtensilsCrossed size={13} /> Cuisine</span>
          <button className={`chip ${cuisine === "all" ? "chip-active" : ""}`} onClick={() => setCuisine("all")}>All</button>
          {CUISINES.map((c) => (
            <button key={c} className={`chip ${cuisine === c ? "chip-active" : ""}`} onClick={() => setCuisine(c)}>{c}</button>
          ))}
        </div>
      </section>

      {/* Pools */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="flex items-center gap-2.5 text-xl font-bold text-white">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-mint" />
            </span>
            Open Pools Near Campus
            {pools && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-slate-300">{open.length} open</span>}
          </h2>
        </div>

        {error && <div className="mb-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}

        {pools === null && !error && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-80 animate-pulse" />
            ))}
          </div>
        )}

        {pools && open.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((p, i) => (<PoolCard key={p.id} pool={p} index={i} />))}
          </div>
        )}

        {pools && open.length === 0 && (
          <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <div className="text-5xl animate-floaty">🫥</div>
            <h3 className="text-lg font-bold text-white">{filtered ? "No open pools match those filters" : "No open pools right now"}</h3>
            <p className="max-w-sm text-sm text-slate-400">
              {filtered ? "Try another pickup spot or cuisine — or start your own pool and let classmates come to you." : "Pools dissolve after delivery. Start a fresh one with “Start a Pool” — or reload the demo pools below."}
            </p>
            {filtered && (
              <button className="btn-ghost" onClick={() => { setSpot("all"); setCuisine("all"); }}>Clear filters</button>
            )}
          </div>
        )}

        {delivering.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 flex items-center gap-2.5 text-lg font-bold text-white">
              <Truck size={18} className="text-sky-300" /> Out for Delivery
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-slate-300">{delivering.length}</span>
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {delivering.map((p, i) => (<PoolCard key={p.id} pool={p} index={i} />))}
            </div>
          </div>
        )}
      </section>

      <div className="flex justify-center">
        <button onClick={resetDemo} disabled={resetting} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-slate-500 transition hover:bg-white/5 hover:text-slate-300 disabled:opacity-50">
          <RotateCcw size={13} className={resetting ? "animate-spin" : ""} /> Reset demo data (re-seed students, 14 pools and order history)
        </button>
      </div>
    </div>
  );
}

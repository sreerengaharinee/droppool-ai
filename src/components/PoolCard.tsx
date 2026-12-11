"use client";

import Link from "next/link";
import { ArrowRight, Landmark, MapPin, Truck, Users } from "lucide-react";
import type { PoolState } from "@/lib/types";
import { money } from "@/lib/pricing";
import CountdownBadge from "./Countdown";
import Crewmate from "./Crewmate";

export default function PoolCard({ pool, index = 0 }: { pool: PoolState; index?: number }) {
  const delivering = pool.status === "DELIVERING";
  const n = pool.memberCount;
  return (
    <article
      className="card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-2xl animate-fadeUp"
      style={{ animationDelay: `${index * 60}ms`, boxShadow: `0 0 0 0 ${pool.accent}00` }}
    >
      <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${pool.accent}, transparent)` }} />
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-20 blur-3xl transition group-hover:opacity-40" style={{ background: pool.accent }} />

      <div className="relative flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `${pool.accent}26`, border: `1px solid ${pool.accent}55` }}>
              {pool.emoji}
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold leading-tight text-white">{pool.restaurant}</h3>
              <p className="truncate text-xs font-medium text-slate-400">{pool.cuisine} · <span className="font-mono text-slate-300">{pool.code}</span></p>
            </div>
          </div>
          <CountdownBadge target={delivering ? pool.deliveryEta : pool.joinDeadline} serverNow={pool.serverNow} mode={delivering ? "delivery" : "join"} />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-900/70 px-3 py-2 text-sm text-slate-200">
          <MapPin size={15} className="shrink-0 text-drop-400" />
          <span className="truncate font-medium">{pool.pickupSpot}</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2.5">
              {pool.members.slice(0, 5).map((m) => (
                <span key={m.id} className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink-800 bg-ink-700" title={m.name}>
                  <Crewmate name={m.name} size={28} />
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
              <Users size={15} className="text-slate-400" />
              {n} {n === 1 ? "student" : "students"} in
            </div>
          </div>
          <span className="text-xs text-slate-500">{n}/{pool.maxMembers}</span>
        </div>

        <div className="rounded-xl bg-white/[0.04] px-3.5 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Your fees + tax on fees</span>
            <span className="tabular text-sm">
              <span className="text-lg font-black text-mint">{money(pool.estimate.yourFeesCents)}</span>
              <span className="ml-1.5 text-slate-500">(vs <span className="line-through decoration-rose-400/70">{money(pool.estimate.soloFeesCents)}</span> solo)</span>
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-mint/30 bg-mint/10 px-3.5 py-2.5">
          <span className="flex items-center gap-2 text-xs font-semibold text-mint">
            <Landmark size={15} /> You save <span className="tabular text-sm font-black">{money(pool.estimate.savedCents)}</span>
          </span>
          <span className="tabular text-xs font-semibold text-slate-300">
            incl. <b className="text-mint">{money(pool.estimate.taxSavedCents)}</b> tax
          </span>
        </div>

        <Link
          href={`/pool/${pool.id}`}
          className={`mt-auto ${delivering ? "btn-ghost" : "btn-primary"} w-full`}
        >
          {delivering ? (<><Truck size={16} /> Track Delivery</>) : (<>View &amp; Join Pool <ArrowRight size={16} className="transition group-hover:translate-x-0.5" /></>)}
        </Link>
      </div>
    </article>
  );
}

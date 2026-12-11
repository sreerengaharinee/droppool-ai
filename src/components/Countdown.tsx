"use client";

import { Clock, Truck } from "lucide-react";
import { fmtClock, useSecondsUntil } from "@/lib/client";

/** Small ticking pill used on pool cards. */
export default function CountdownBadge({ target, serverNow, mode = "join" }: { target: string | null; serverNow: string; mode?: "join" | "delivery" }) {
  const sec = useSecondsUntil(target, serverNow);
  const urgent = sec > 0 && sec < 300;
  const Icon = mode === "join" ? Clock : Truck;
  const tone = mode === "delivery" ? "border-sky-400/40 bg-sky-400/15 text-sky-200" : urgent ? "border-rose-400/50 bg-rose-500/20 text-rose-200" : "border-white/15 bg-white/10 text-white";
  return (
    <span title={mode === "join" ? "Time left to join & buy" : "Time until delivery arrives"} className={`tabular inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${tone} ${urgent ? "animate-pulse" : ""}`}>
      <Icon size={13} />
      {mode === "delivery" && sec === 0 ? "Arrived" : fmtClock(sec)}
    </span>
  );
}

/** Big circular countdown for the pool room. */
export function CountdownRing({ target, serverNow, totalSec = 1800, label, accent = "#7c5cff", done }: { target: string | null; serverNow: string; totalSec?: number; label: string; accent?: string; done?: string }) {
  const sec = useSecondsUntil(target, serverNow);
  const r = 52;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(1, sec / totalSec);
  const urgent = sec > 0 && sec < 300;
  return (
    <div className="relative grid h-36 w-36 shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="8" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={urgent ? "#fb7185" : accent} strokeWidth="8" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} style={{ transition: "stroke-dashoffset 1s linear, stroke .3s" }} />
      </svg>
      <div className="text-center">
        <div className={`tabular text-3xl font-black leading-none ${urgent ? "text-rose-300" : "text-white"}`}>{sec === 0 && done ? done : fmtClock(sec)}</div>
        <div className="mt-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</div>
      </div>
    </div>
  );
}

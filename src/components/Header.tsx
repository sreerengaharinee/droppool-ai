"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bot, DoorOpen, Plus, TrendingUp } from "lucide-react";
import { api, usePolling } from "@/lib/client";
import type { CampusStats } from "@/lib/types";
import AIDrawer from "./AIDrawer";
import AccountMenu from "./AccountMenu";
import StartPoolModal from "./StartPoolModal";

function useCountUp(target: number): number {
  const [val, setVal] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 700);
      const v = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)));
      setVal(v);
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return val;
}

export default function Header() {
  const router = useRouter();
  const [stats, setStats] = useState<CampusStats | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState("");

  usePolling(async () => {
    try {
      setStats(await api<CampusStats>("/api/stats"));
    } catch {
      /* header pill is decorative; stay quiet */
    }
  }, 6000);

  const saved = useCountUp(stats ? Math.round(stats.savedCents / 100) : 0);
  const taxSaved = useCountUp(stats ? Math.round(stats.taxSavedCents / 100) : 0);

  const joinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (c.length !== 6) return setCodeErr("Room codes are 6 characters");
    try {
      const { pool } = await api<{ pool: { id: string } }>(`/api/pools/${c}`);
      setCode("");
      setCodeErr("");
      router.push(`/pool/${pool.id}`);
    } catch (err) {
      setCodeErr(err instanceof Error ? err.message : "Room not found");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-drop to-mint shadow-lg shadow-drop/30">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="currentColor" aria-hidden>
                <path d="M12 2.5c3.4 4.1 6 7.2 6 10.6a6 6 0 0 1-12 0c0-3.4 2.6-6.5 6-10.6Z" />
              </svg>
            </span>
            <span className="text-lg font-black tracking-tight text-white">Drop<span className="text-mint">Pool</span></span>
          </Link>

          <div className="order-last flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-slate-200 sm:order-none sm:w-auto" aria-live="polite">
            <TrendingUp size={14} className="text-mint" />
            <span className="tabular"><b className="text-mint">${saved}</b> Saved on Fees &amp; Tax This Week</span>
            <span className="text-slate-600">•</span>
            <span className="tabular"><b className="text-sun">${taxSaved}</b> of it Tax</span>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <form onSubmit={joinByCode} className="relative hidden md:block">
              <DoorOpen size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={code}
                onChange={(e) => { setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase()); setCodeErr(""); }}
                placeholder="ROOM CODE"
                aria-label="Join by room code"
                className="input w-36 pl-9 font-mono tracking-widest"
              />
              {codeErr && <p className="absolute left-0 top-full mt-1 w-56 rounded-lg bg-rose-500/90 px-2.5 py-1.5 text-xs text-white shadow-lg">{codeErr}</p>}
            </form>

            <button onClick={() => setStartOpen(true)} className="btn-ghost">
              <Plus size={16} /> <span className="hidden sm:inline">Start a Pool</span><span className="sm:hidden">Start</span>
            </button>

            <button onClick={() => setAiOpen(true)} className="btn-primary animate-glow">
              <Bot size={16} />
              <span className="hidden sm:inline">Connect Your AI</span>
              <span className="sm:hidden">AI</span>
              <span className="hidden rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide lg:inline">MCP Ready</span>
            </button>

            <AccountMenu />
          </div>

          {/* Mobile room-code input */}
          <form onSubmit={joinByCode} className="relative order-last w-full md:hidden">
            <DoorOpen size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={code}
              onChange={(e) => { setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase()); setCodeErr(""); }}
              placeholder="Join by room code"
              aria-label="Join by room code"
              className="input pl-9 font-mono tracking-widest"
            />
            {codeErr && <p className="mt-1 text-xs text-rose-300">{codeErr}</p>}
          </form>
        </div>
      </header>

      <AIDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
      <StartPoolModal open={startOpen} onClose={() => setStartOpen(false)} />
    </>
  );
}

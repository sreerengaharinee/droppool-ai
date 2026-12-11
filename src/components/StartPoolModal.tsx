"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, MapPin, Rocket, X } from "lucide-react";
import { CATALOG, PICKUP_SPOTS } from "@/lib/catalog";
import { api, pingRefresh } from "@/lib/client";
import { money } from "@/lib/pricing";
import type { PoolState } from "@/lib/types";

export default function StartPoolModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [key, setKey] = useState(CATALOG[0].key);
  const [spot, setSpot] = useState<string>(PICKUP_SPOTS[0].name);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const submit = async () => {
    setBusy(true);
    setErr("");
    try {
      const { pool } = await api<{ pool: PoolState }>("/api/pools", { json: { restaurantKey: key, pickupSpot: spot } });
      pingRefresh();
      onClose();
      router.push(`/pool/${pool.id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't start the pool");
    } finally {
      setBusy(false);
    }
  };

  const chosen = CATALOG.find((c) => c.key === key)!;

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/70 p-0 backdrop-blur-sm sm:place-items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Start a pool" onClick={(e) => e.stopPropagation()} className="card max-h-[92vh] w-full max-w-2xl animate-pop overflow-y-auto rounded-b-none bg-ink-800 p-5 sm:rounded-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-black text-white">Start a Pool</h2>
            <p className="text-sm text-slate-400">Opens a room with a fresh 6-character code and a 30-minute join timer.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"><X size={18} /></button>
        </div>

        <label className="label">Restaurant</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CATALOG.map((c) => (
            <button
              key={c.key}
              onClick={() => setKey(c.key)}
              className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${key === c.key ? "border-drop bg-drop/15" : "border-white/10 bg-ink-900/60 hover:border-white/25"}`}
            >
              <span className="text-2xl">{c.emoji}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white">{c.restaurant}</span>
                <span className="text-xs text-slate-400">{c.cuisine}</span>
              </span>
            </button>
          ))}
        </div>

        <label className="label mt-5 flex items-center gap-1.5"><MapPin size={12} /> Campus pickup pin</label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PICKUP_SPOTS.map((s) => (
            <button key={s.name} onClick={() => setSpot(s.name)} className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${spot === s.name ? "border-mint bg-mint/10" : "border-white/10 bg-ink-900/60 hover:border-white/25"}`}>
              <span className="text-xl">{s.emoji}</span>
              <span>
                <span className="block text-sm font-semibold text-white">{s.name}</span>
                <span className="text-xs text-slate-400">{s.hint}</span>
              </span>
            </button>
          ))}
        </div>

        <p className="mt-5 rounded-xl bg-white/[0.04] p-3 text-xs text-slate-400">
          {chosen.emoji} <b className="text-slate-200">{chosen.restaurant}</b>: one pooled delivery fee of {money(chosen.fees.groupDeliveryFee)} is split across everyone who joins (solo would be {money(chosen.fees.soloDeliveryFee)} + service fees each). Fewer fees also means less sales tax charged on them ({(chosen.fees.taxRateBp / 100).toFixed(3).replace(/0+$/, "")}% here).
        </p>

        {err && <p className="mt-3 text-sm text-rose-300">{err}</p>}
        <button onClick={submit} disabled={busy} className="btn-primary mt-5 w-full py-3 text-base">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Rocket size={18} />} Open the pool
        </button>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Landmark, PiggyBank, Receipt, ShoppingBag, UtensilsCrossed } from "lucide-react";
import Crewmate from "@/components/Crewmate";
import { api, usePolling } from "@/lib/client";
import { money } from "@/lib/pricing";
import type { OrderHistoryItem, UserProfile } from "@/lib/types";

const ago = (iso: string) => {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
};

export default function MyOrders() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [state, setState] = useState<"loading" | "guest" | "error" | "ok">("loading");
  const [err, setErr] = useState("");

  usePolling(async () => {
    try {
      setProfile(await api<UserProfile>("/api/me"));
      setState("ok");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Couldn't load your orders";
      if (/sign in/i.test(msg)) setState("guest");
      else {
        setErr(msg);
        setState("error");
      }
    }
  }, 8000);

  if (state === "loading") return <div className="card h-64 animate-pulse" />;
  if (state === "guest" || state === "error") {
    return (
      <div className="card mx-auto mt-10 flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
        <div className="text-5xl">🧾</div>
        <h1 className="text-xl font-black text-white">{state === "guest" ? "Sign in to see your orders" : "Something went wrong"}</h1>
        <p className="text-sm text-slate-400">{state === "guest" ? "Use the account menu in the header to pick a demo student." : err}</p>
        <Link href="/" className="btn-primary mt-2">Back to the lobby</Link>
      </div>
    );
  }

  const { user, lifetime: l, orders, activePoolId } = profile!;
  const live = orders.filter((o) => o.status !== "DISSOLVED");
  const past = orders.filter((o) => o.status === "DISSOLVED");

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"><ArrowLeft size={15} /> All pools</Link>

      <section className="card flex flex-wrap items-center gap-5 p-5 sm:p-6">
        <Crewmate name={user.name} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-black text-white">{user.name}</h1>
          <p className="text-sm text-slate-400">{user.year} · {user.major} · {user.residence}</p>
          <p className="mt-1 font-mono text-xs text-slate-500">@{user.handle}</p>
        </div>
        {activePoolId && <Link href={`/pool/${activePoolId}`} className="btn-primary">Open my live order</Link>}
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={PiggyBank} label="Saved on fees & tax" value={money(l.savedCents)} tone="text-mint" />
        <Tile icon={Landmark} label="…of it tax on fees" value={money(l.taxSavedCents)} tone="text-sun" />
        <Tile icon={ShoppingBag} label="Orders" value={String(l.orders)} />
        <Tile icon={UtensilsCrossed} label="Go-to cuisine" value={l.favoriteCuisine ?? "—"} />
      </section>

      <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-400">
        <b className="text-slate-200">How these numbers work:</b> pooling replaces separate delivery, service and small-order fees with one shared delivery fee. Where fees are taxable, the tax on them shrinks too — that&apos;s the &ldquo;tax&rdquo; figure. Sales tax on the food itself is set by law and is the same solo or pooled.
      </p>

      {live.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-white">In progress</h2>
          <div className="space-y-3">{live.map((o) => (<OrderRow key={o.memberId} o={o} />))}</div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold text-white">Order history <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-slate-300">{past.length}</span></h2>
        {past.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-400">No finished orders yet. Join a pool and your savings will show up here.</div>
        ) : (
          <div className="space-y-3">{past.map((o) => (<OrderRow key={o.memberId} o={o} />))}</div>
        )}
      </section>
    </div>
  );
}

function Tile({ icon: Icon, label, value, tone = "text-white" }: { icon: typeof Receipt; label: string; value: string; tone?: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500"><Icon size={14} /> {label}</div>
      <div className={`tabular mt-1.5 text-2xl font-black ${tone}`}>{value}</div>
    </div>
  );
}

function OrderRow({ o }: { o: OrderHistoryItem }) {
  const live = o.status !== "DISSOLVED";
  return (
    <article className="card flex flex-wrap items-center gap-4 p-4">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `${o.accent}26`, border: `1px solid ${o.accent}55` }}>{o.emoji}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-white">{o.restaurant}</h3>
          {live && <span className="rounded-full bg-mint/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mint">{o.status === "OPEN" ? "Open" : "Out for delivery"}</span>}
        </div>
        <p className="truncate text-sm text-slate-400">{o.itemName}</p>
        <p className="text-xs text-slate-500">{ago(o.joinedAt)} · {o.pickupSpot} · {o.poolSize} students</p>
      </div>
      <dl className="tabular grid grid-cols-3 gap-x-5 text-right text-xs">
        <div><dt className="text-slate-500">Food</dt><dd className="font-semibold text-slate-200">{money(o.itemCents)}</dd></div>
        <div><dt className="text-slate-500">Tax</dt><dd className="font-semibold text-slate-200">{money(o.taxCents)}</dd></div>
        <div><dt className="text-slate-500">Total</dt><dd className="font-bold text-white">{money(o.totalCents)}</dd></div>
      </dl>
      <div className="tabular min-w-[6.5rem] rounded-xl bg-mint/10 px-3 py-2 text-right">
        <div className="text-[10px] font-bold uppercase tracking-wider text-mint/80">Saved</div>
        <div className="font-black text-mint">{money(o.savedCents)}</div>
        <div className="text-[10px] text-slate-400">{money(o.taxSavedCents)} tax</div>
      </div>
      {live && <Link href={`/pool/${o.poolId}`} className="btn-ghost py-2 text-xs">Open</Link>}
    </article>
  );
}

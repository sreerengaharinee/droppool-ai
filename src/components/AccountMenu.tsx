"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Receipt, UserRound } from "lucide-react";
import { AUTO_SIGNIN_KEY, api, pingRefresh, pingSession, store, useMe } from "@/lib/client";
import type { UserDTO } from "@/lib/types";
import Crewmate from "./Crewmate";

/** Demo accounts: pick any student (no password in this build). First visit signs you in as the demo "you". */
export default function AccountMenu() {
  const { me, ready } = useMe();
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<UserDTO[] | null>(null);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);

  const signIn = async (userId: string) => {
    await api("/api/session", { json: { userId } });
    pingSession();
    pingRefresh();
    setOpen(false);
  };

  // First visit: start signed in as the demo student so the app feels used, not empty.
  useEffect(() => {
    if (!ready || me || store.get(AUTO_SIGNIN_KEY)) return;
    store.set(AUTO_SIGNIN_KEY, "1");
    api<{ users: UserDTO[] }>("/api/users")
      .then((r) => (r.users[0] ? signIn(r.users[0].id) : undefined))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, me]);

  useEffect(() => {
    if (!open) return;
    if (!users) api<{ users: UserDTO[] }>("/api/users").then((r) => setUsers(r.users)).catch(() => setUsers([]));
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, users]);

  const signOut = async () => {
    await api("/api/session", { method: "DELETE" });
    store.set(AUTO_SIGNIN_KEY, "1"); // don't silently sign back in
    pingSession();
    pingRefresh();
    setOpen(false);
  };

  const shown = (users ?? []).filter((u) => !q || u.name.toLowerCase().includes(q.toLowerCase()) || u.major.toLowerCase().includes(q.toLowerCase()));

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="btn-ghost gap-2 px-2.5 py-1.5">
        {me ? <Crewmate name={me.name} size={26} /> : <UserRound size={16} />}
        <span className="hidden max-w-[7.5rem] truncate text-sm font-semibold sm:inline">{me ? me.name.split(" ")[0] : "Sign in"}</span>
        <ChevronDown size={14} className="text-slate-400" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-80 animate-pop overflow-hidden rounded-2xl border border-white/10 bg-ink-800 shadow-2xl">
          {me ? (
            <div className="border-b border-white/10 p-4">
              <div className="flex items-center gap-3">
                <Crewmate name={me.name} size={44} />
                <div className="min-w-0">
                  <div className="truncate font-bold text-white">{me.name}</div>
                  <div className="truncate text-xs text-slate-400">{me.year} · {me.major}</div>
                  <div className="truncate text-xs text-slate-500">{me.residence}</div>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Link href="/me" onClick={() => setOpen(false)} className="btn-ghost flex-1 py-2 text-xs"><Receipt size={14} /> My orders &amp; savings</Link>
                <button onClick={signOut} className="btn-ghost py-2 text-xs" aria-label="Sign out"><LogOut size={14} /> Sign out</button>
              </div>
            </div>
          ) : (
            <p className="border-b border-white/10 p-4 text-xs text-slate-400">You&apos;re browsing as a guest. Pick a demo student to order as — no password in this build.</p>
          )}

          <div className="p-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Switch student…" aria-label="Search students" className="input mb-2 py-2 text-sm" />
            <ul className="scroll-thin max-h-64 space-y-0.5 overflow-y-auto">
              {users === null && <li className="px-2 py-3 text-xs text-slate-500">Loading students…</li>}
              {shown.map((u) => (
                <li key={u.id}>
                  <button onClick={() => signIn(u.id)} className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/10 ${me?.id === u.id ? "bg-mint/10" : ""}`}>
                    <Crewmate name={u.name} size={28} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white">{u.name}</span>
                      <span className="block truncate text-[11px] text-slate-500">{u.year} · {u.major}</span>
                    </span>
                  </button>
                </li>
              ))}
              {users && shown.length === 0 && <li className="px-2 py-3 text-xs text-slate-500">No students match “{q}”.</li>}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

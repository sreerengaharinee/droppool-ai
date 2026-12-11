"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bot, Check, CheckCircle2, Clock, Copy, Loader2, MapPin, Plug, Send, Sparkles, Terminal, X, Zap } from "lucide-react";
import { api, fmtClock, NAME_KEY, pingRefresh, store, useMe } from "@/lib/client";
import { DEFAULT_TIP_PCT, TIP_PRESETS, money, tipFor } from "@/lib/pricing";
import type { ConciergeResult } from "@/lib/concierge";

const EXAMPLES = [
  "spicy noodles under $14 near Main Library",
  "cheap vegan lunch at Student Center",
  "pizza ASAP near Founders Hall",
  "something healthy under $18",
];

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, i) => (i % 2 ? <b key={i} className="text-white">{part}</b> : <span key={i}>{part}</span>))}
    </>
  );
}

export default function AIDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { me } = useMe();
  const [manifest, setManifest] = useState<string>("");
  const [claudeCode, setClaudeCode] = useState<string>("");
  const [copied, setCopied] = useState<"json" | "cmd" | null>(null);

  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<ConciergeResult | null>(null);
  const [shownSteps, setShownSteps] = useState(0);
  const [name, setName] = useState("");
  const [tipPct, setTipPct] = useState<number>(DEFAULT_TIP_PCT);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState<{ poolId: string; fees: number; saved: number; taxSaved: number; item: string } | null>(null);
  const [joinErr, setJoinErr] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!open) return;
    setName(store.get(NAME_KEY) ?? "");
    api<{ connect?: { claude_code?: string } }>("/api/mcp-manifest")
      .then((m) => {
        setManifest(JSON.stringify(m, null, 2));
        setClaudeCode(m.connect?.claude_code ?? "");
      })
      .catch(() => setManifest("// Couldn't load /api/mcp-manifest"));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const ask = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setQ(message);
    setBusy(true);
    setErr("");
    setResult(null);
    setJoined(null);
    setJoinErr("");
    setShownSteps(0);
    timers.current.forEach(clearTimeout);
    try {
      const res = await api<ConciergeResult>("/api/ai-agent", { json: { message } });
      setResult(res);
      setTipPct(DEFAULT_TIP_PCT);
      // Reveal the agent's "thinking" one step at a time so the scan is visible on stage.
      res.steps.forEach((_, i) => {
        timers.current.push(setTimeout(() => setShownSteps(i + 1), 350 * (i + 1)));
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Your AI couldn't be reached");
    } finally {
      setBusy(false);
    }
  };

  const stepsDone = result ? shownSteps >= result.steps.length : false;
  const rec = result?.recommendation ?? null;

  const autoJoin = async () => {
    if (!rec) return;
    const n = (me?.name ?? name).trim();
    if (n.length < 2) return setJoinErr("Add your name so the pool knows who you are.");
    setJoining(true);
    setJoinErr("");
    try {
      const res = await api<{ member: { id: string; feesCents: number; savedCents: number; taxSavedCents: number; itemName: string } }>(`/api/pools/${rec.poolId}/join`, {
        json: { ...(me ? {} : { name: n }), menuItemId: rec.itemId, tipPercent: tipPct, viaAgent: true },
      });
      store.set(NAME_KEY, n);
      // Remember which seat is ours so the pool room shows "You".
      store.set(`droppool:me:${rec.poolId}`, res.member.id);
      setJoined({ poolId: rec.poolId, fees: res.member.feesCents, saved: res.member.savedCents, taxSaved: res.member.taxSavedCents, item: res.member.itemName });
      pingRefresh();
    } catch (e) {
      setJoinErr(e instanceof Error ? e.message : "Couldn't join");
    } finally {
      setJoining(false);
    }
  };

  const copy = async (what: "json" | "cmd", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard may be unavailable on http */
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Connect your AI" onClick={(e) => e.stopPropagation()} className="scroll-thin flex h-full w-full max-w-xl animate-slideIn flex-col overflow-y-auto border-l border-white/10 bg-ink-900 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-ink-900/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-drop to-mint"><Bot size={20} className="text-white" /></span>
            <div>
              <h2 className="text-lg font-black leading-tight text-white">Connect Your AI</h2>
              <p className="flex items-center gap-1.5 text-xs text-mint"><span className="h-1.5 w-1.5 rounded-full bg-mint" /> MCP server live on this machine</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X size={18} /></button>
        </div>

        <div className="space-y-7 p-5">
          {/* Ask box */}
          <section>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-white"><Sparkles size={15} className="text-drop-400" /> Ask Your Connected AI</h3>
            <form onSubmit={(e) => { e.preventDefault(); void ask(q); }} className="flex gap-2">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="spicy noodles under $14 near Main Library" className="input" aria-label="Tell your AI what you're craving" />
              <button type="submit" disabled={busy || !q.trim()} className="btn-primary px-4" aria-label="Ask">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </form>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <button key={ex} onClick={() => void ask(ex)} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 transition hover:border-drop/50 hover:bg-drop/15 hover:text-white">{ex}</button>
              ))}
            </div>
            {err && <p className="mt-3 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{err}</p>}

            {result && (
              <div className="mt-4 space-y-3 animate-fadeUp">
                {/* Agent trace */}
                <ol className="space-y-1.5 rounded-xl border border-white/10 bg-black/30 p-3.5 font-mono text-xs">
                  {result.steps.slice(0, shownSteps).map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-300 animate-fadeUp">
                      <Check size={13} className="mt-0.5 shrink-0 text-mint" /> <span>{s}</span>
                    </li>
                  ))}
                  {!stepsDone && (
                    <li className="flex items-center gap-2 text-slate-500"><Loader2 size={13} className="animate-spin" /> scanning pools…</li>
                  )}
                </ol>

                {stepsDone && (
                  <div className="space-y-3 animate-fadeUp">
                    <div className="rounded-xl border border-drop/30 bg-drop/10 p-4 text-sm leading-relaxed text-slate-200">
                      <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-drop-400">
                        <Bot size={13} /> {result.mode === "local" ? "Offline concierge" : result.mode === "anthropic" ? "Claude" : "ChatGPT"}
                      </div>
                      <Rich text={result.reply} />
                    </div>

                    {rec && (
                      <div className="card overflow-hidden border-mint/30">
                        <div className="flex items-center gap-3 border-b border-white/10 bg-mint/10 px-4 py-3">
                          <span className="text-2xl">{rec.emoji}</span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-bold text-white">{rec.itemName}</div>
                            <div className="truncate text-xs text-slate-400">{rec.restaurant} · room {rec.code}</div>
                          </div>
                          <div className="text-right">
                            <div className="tabular text-lg font-black text-white">{money(rec.itemCents)}</div>
                            <div className="text-[10px] uppercase tracking-wide text-slate-400">dish</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-white/10 text-center text-xs">
                          <div className="p-3"><div className="tabular text-base font-black text-mint">{money(rec.yourFeesCents)}</div><div className="text-slate-400">fees + fee tax (vs {money(rec.soloFeesCents)})</div></div>
                          <div className="p-3"><div className="tabular text-base font-black text-white">{money(rec.estTotalCents - rec.tipCents + tipFor(rec.itemCents, tipPct))}</div><div className="text-slate-400">all-in est.</div></div>
                          <div className="p-3"><div className="tabular flex items-center justify-center gap-1 text-base font-black text-sun"><Clock size={13} />{fmtClock(rec.secondsLeft)}</div><div className="text-slate-400">to join</div></div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 border-t border-white/10 px-4 py-2.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-slate-300"><MapPin size={11} /> {rec.pickupSpot}</span>
                          {rec.reasons.map((r) => (<span key={r} className="rounded-full bg-mint/15 px-2 py-0.5 text-[11px] text-mint">{r}</span>))}
                        </div>

                        {joined ? (
                          <div className="space-y-3 border-t border-white/10 p-4">
                            <div className="flex items-start gap-3 text-sm text-slate-200">
                              <CheckCircle2 className="mt-0.5 shrink-0 text-mint" size={20} />
                              <div><b className="text-white">You&apos;re in!</b> {joined.item} is reserved. Your fees: <b className="text-mint">{money(joined.fees)}</b> — you saved {money(joined.saved)} vs ordering solo{joined.taxSaved > 0 ? <>, including <b className="text-mint">{money(joined.taxSaved)}</b> in tax</> : null}.</div>
                            </div>
                            <button className="btn-mint w-full" onClick={() => { onClose(); router.push(`/pool/${joined.poolId}`); }}>Open the pool room</button>
                          </div>
                        ) : (
                          <div className="space-y-3 border-t border-white/10 p-4">
                            <div className="grid grid-cols-[1fr_auto] gap-3">
                              <div>
                                <label className="label">{me ? "Ordering as" : "Your name"}</label>
                                {me ? (
                                  <div className="input flex items-center text-sm font-semibold text-white">{me.name}</div>
                                ) : (
                                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="e.g. Sam Rivera" className="input" />
                                )}
                              </div>
                              <div>
                                <label className="label">Rider tip (optional)</label>
                                <div className="flex gap-1">
                                  {TIP_PRESETS.map((t) => (
                                    <button key={t} type="button" onClick={() => setTipPct(t)} className={`rounded-lg border px-2.5 py-2.5 text-xs font-bold transition ${tipPct === t ? "border-mint bg-mint/20 text-mint" : "border-white/10 bg-ink-900 text-slate-300 hover:border-white/30"}`}>
                                      {t === 0 ? "None" : `${t}%`}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                            {joinErr && <p className="text-sm text-rose-300">{joinErr}</p>}
                            <button onClick={autoJoin} disabled={joining} className="btn-mint w-full py-3 text-base">
                              {joining ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />} Auto-Join This Pool
                            </button>
                            <p className="text-center text-[11px] text-slate-500">Demo checkout — no card is charged.</p>
                          </div>
                        )}
                      </div>
                    )}

                    {result.alternatives.length > 0 && (
                      <div>
                        <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">Other good matches</div>
                        <div className="space-y-1.5">
                          {result.alternatives.map((a) => (
                            <button key={a.poolId} onClick={() => { onClose(); router.push(`/pool/${a.poolId}`); }} className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left text-sm transition hover:bg-white/[0.07]">
                              <span className="text-xl">{a.emoji}</span>
                              <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-white">{a.itemName}</span><span className="text-xs text-slate-400">{a.restaurant} · {a.pickupSpot}</span></span>
                              <span className="tabular text-sm font-bold text-slate-200">{money(a.estTotalCents)}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* MCP manifest */}
          <section>
            <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-white"><Plug size={15} className="text-mint" /> Connect Claude, ChatGPT &amp; friends</h3>
            <p className="mb-3 text-xs text-slate-400">Any MCP-capable assistant can search, inspect and join pools using the tools below. This is the live response from <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-slate-200">GET /api/mcp-manifest</code>.</p>

            {claudeCode && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5">
                <Terminal size={14} className="shrink-0 text-slate-500" />
                <code className="scroll-thin min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-slate-200">{claudeCode}</code>
                <button onClick={() => copy("cmd", claudeCode)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Copy command">
                  {copied === "cmd" ? <Check size={14} className="text-mint" /> : <Copy size={14} />}
                </button>
              </div>
            )}

            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/40">
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span>mcp-manifest.json</span>
                <button onClick={() => copy("json", manifest)} className="flex items-center gap-1.5 rounded-md px-2 py-1 normal-case tracking-normal text-slate-400 hover:bg-white/10 hover:text-white">
                  {copied === "json" ? <><Check size={13} className="text-mint" /> Copied</> : <><Copy size={13} /> Copy JSON</>}
                </button>
              </div>
              <pre className="scroll-thin max-h-96 overflow-auto p-3.5 font-mono text-[11px] leading-relaxed text-emerald-200/90">{manifest || "Loading…"}</pre>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

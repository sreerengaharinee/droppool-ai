"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    method: init?.method ?? (init?.json !== undefined ? "POST" : "GET"),
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

/** Re-renders every `ms` and returns the current timestamp. */
export function useTick(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Seconds remaining until `targetIso`, corrected for client/server clock skew. */
export function useSecondsUntil(targetIso: string | null | undefined, serverNowIso: string | undefined): number {
  const now = useTick(1000);
  const offset = useMemo(() => (serverNowIso ? Date.parse(serverNowIso) - Date.now() : 0), [serverNowIso]);
  if (!targetIso) return 0;
  return Math.max(0, Math.ceil((Date.parse(targetIso) - (now + offset)) / 1000));
}

export const fmtClock = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export const REFRESH_EVENT = "droppool:refresh";
export const pingRefresh = () => window.dispatchEvent(new Event(REFRESH_EVENT));

export const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private mode etc. */
    }
  },
};

export const NAME_KEY = "droppool:name";
export const meKey = (poolId: string) => `droppool:me:${poolId}`;

/** Re-run `fn` on an interval, on mount, when `deps` change, and whenever the app asks for a refresh. Always calls the latest `fn`. */
export function usePolling(fn: () => void | Promise<void>, ms: number, deps: unknown[] = []) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const run = () => void ref.current();
    run();
    const t = setInterval(run, ms);
    window.addEventListener(REFRESH_EVENT, run);
    return () => {
      clearInterval(t);
      window.removeEventListener(REFRESH_EVENT, run);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, ...deps]);
}

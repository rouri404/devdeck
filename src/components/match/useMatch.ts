"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { MatchView } from "@/lib/match/engine";

export type Result = { ok: true } | { ok: false; code: string; message: string };

const POLL_MS = 1000;
const SAFETY_MS = 5000;
const PING_MS = 10_000;

const done = (v: MatchView | null) => v?.status === "fim" || v?.status === "expirada";

function useVisible() {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener("visibilitychange", cb);
      return () => document.removeEventListener("visibilitychange", cb);
    },
    () => !document.hidden,
    () => true,
  );
}

export function useMatch(id: string) {
  const [view, setView] = useState<MatchView | null>(null);
  const [missing, setMissing] = useState(false);
  const [live, setLive] = useState(false);
  const offset = useRef(0);
  const cur = useRef<MatchView | null>(null);
  const busy = useRef<Promise<Result> | null>(null);
  const visible = useVisible();

  const call = useCallback(
    async (path = "", body?: object): Promise<Result> => {
      try {
        const r = await fetch(`/api/v1/matches/${encodeURIComponent(id)}${path}`, {
          method: path ? "POST" : "GET",
          cache: "no-store",
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        const json = await r.json().catch(() => null);
        if (!r.ok) {
          if (r.status === 404 && json?.error?.code === "NOT_FOUND") setMissing(true);
          return { ok: false, code: json?.error?.code ?? "HTTP", message: json?.error?.message ?? "Falha na conexão" };
        }
        const { now, ...v } = json as MatchView & { now: number };
        offset.current = now - Date.now();
        const c = cur.current;
        if (!c || v.version > c.version || v.you !== c.you) {
          cur.current = v;
          setView(v);
        }
        return { ok: true };
      } catch {
        return { ok: false, code: "NET", message: "Sem conexão" };
      }
    },
    [id],
  );

  const refresh = useCallback(() => {
    busy.current ??= call().finally(() => (busy.current = null));
    return busy.current;
  }, [call]);

  const isPlayer = !!view?.you;
  const status = view?.status ?? null;
  const over = done(view);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!visible || over) return;
    refresh();
    const t = setInterval(refresh, live ? SAFETY_MS : POLL_MS);
    return () => clearInterval(t);
  }, [visible, over, live, refresh]);

  useEffect(() => {
    if (!isPlayer || over) return;
    const go = () => call("/ping");
    go();
    const t = setInterval(go, PING_MS);
    return () => clearInterval(t);
  }, [isPlayer, over, call]);

  const mustConfirm = isPlayer && status === "contagem" && !view?.startsAt && view?.waitingFor === view?.you;
  useEffect(() => {
    if (mustConfirm && visible) call("/ready");
  }, [mustConfirm, visible, call]);

  const deadline = status === "contagem" ? view?.startsAt : status === "jogando" ? view?.roundEndsAt : null;
  useEffect(() => {
    if (!deadline) return;
    const wait = deadline - (Date.now() + offset.current) + 120;
    const t = setTimeout(() => (isPlayer ? call("/ping") : refresh()), Math.max(0, wait));
    return () => clearTimeout(t);
  }, [deadline, isPlayer, call, refresh]);

  useEffect(() => {
    if (!isPlayer || over) return;
    let es: EventSource | null = null;
    let stop = false;
    (async () => {
      try {
        const r = await fetch(`/api/v1/realtime/token?match=${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!r.ok || stop) return;
        const { token } = await r.json();
        if (!token || stop) return;
        es = new EventSource(`https://realtime.ably.io/sse?v=1.2&channels=${encodeURIComponent(`devdeck:match:${id}`)}&accessToken=${encodeURIComponent(token)}`);
        es.onopen = () => setLive(true);
        es.onerror = () => setLive(false);
        es.onmessage = () => {
          if (!document.hidden) refresh();
        };
      } catch {
        setLive(false);
      }
    })();
    return () => {
      stop = true;
      es?.close();
      setLive(false);
    };
  }, [id, isPlayer, over, refresh]);

  const join = useCallback(() => call("/join"), [call]);
  const play = useCallback((card: string, round: number) => call("/play", { card, round }), [call]);
  const serverNow = useCallback(() => Date.now() + offset.current, []);

  return { view, missing, live, join, play, refresh, serverNow };
}

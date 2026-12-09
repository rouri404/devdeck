"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { MatchView } from "@/lib/match/engine";
import { parseFx, type FxMsg } from "@/lib/match/fx";

export type Result = { ok: true } | { ok: false; code: string; message: string };

const POLL_MS = 1000;
const SAFETY_MS = 5000;
const PING_MS = 10_000;
const WATCH_MS = 2000;
const channel = (id: string) => `devdeck:match:${id}`;

export type Fx = { on: boolean; send: (m: FxMsg) => void; listen: (cb: (from: string, m: FxMsg) => void) => () => void };

// Desafio acabado segue vivo: dá para pedir revanche na mesma mesa.
const done = (v: MatchView | null) => v?.status === "expirada" || (v?.status === "fim" && v.mode === "treino");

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

export function useMatch(id: string, viewer: string | null = null) {
  const [view, setView] = useState<MatchView | null>(null);
  const [missing, setMissing] = useState(false);
  const [live, setLive] = useState(false);
  const offset = useRef(0);
  const cur = useRef<MatchView | null>(null);
  const busy = useRef<Promise<Result> | null>(null);
  const visible = useVisible();
  const token = useRef<string | null>(null);
  const heard = useRef(new Set<(from: string, m: FxMsg) => void>());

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
  const watchable = !!view && (isPlayer || view.mode === "desafio");

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!visible || over) return;
    refresh();
    const t = setInterval(refresh, live ? SAFETY_MS : isPlayer || status === "aberta" ? POLL_MS : WATCH_MS);
    return () => clearInterval(t);
  }, [visible, over, live, isPlayer, status, refresh]);

  useEffect(() => {
    if (!isPlayer || over) return;
    const go = () => call("/ping");
    go();
    const t = setInterval(go, PING_MS);
    return () => clearInterval(t);
  }, [isPlayer, over, call]);

  const deadline = status === "contagem" ? view?.startsAt : status === "jogando" ? view?.roundEndsAt : null;
  useEffect(() => {
    if (!deadline) return;
    const wait = deadline - (Date.now() + offset.current) + 120;
    const t = setTimeout(() => (isPlayer ? call("/ping") : refresh()), Math.max(0, wait));
    return () => clearTimeout(t);
  }, [deadline, isPlayer, call, refresh]);

  useEffect(() => {
    if (!watchable || status === "expirada") return;
    let es: EventSource | null = null;
    let stop = false;
    (async () => {
      try {
        const r = await fetch(`/api/v1/realtime/token?match=${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!r.ok || stop) return;
        const { token: key } = await r.json();
        if (!key || stop) return;
        token.current = key;
        const channels = `${channel(id)},${channel(id)}:fx`;
        es = new EventSource(`https://realtime.ably.io/sse?v=1.2&channels=${encodeURIComponent(channels)}&accessToken=${encodeURIComponent(key)}`);
        es.onopen = () => setLive(true);
        es.onerror = () => setLive(false);
        es.onmessage = (e) => {
          if (document.hidden) return;
          let msg: { channel?: string; clientId?: string; data?: unknown } = {};
          try {
            msg = JSON.parse(e.data);
          } catch {}
          if (!msg.channel?.endsWith(":fx")) return void refresh();
          const m = parseFx(msg.data);
          if (m && msg.clientId) heard.current.forEach((cb) => cb(msg.clientId!, m));
        };
      } catch {
        setLive(false);
      }
    })();
    return () => {
      stop = true;
      es?.close();
      token.current = null;
      setLive(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- só reconecta quando a mesa expira, não a cada mudança de estado
  }, [id, watchable, isPlayer, status === "expirada", refresh]);

  const join = useCallback(() => call("/join"), [call]);
  const ready = useCallback(() => call("/ready"), [call]);
  const rematch = useCallback(() => call("/rematch"), [call]);
  const play = useCallback((card: string, round: number) => call("/play", { card, round }), [call]);
  const serverNow = useCallback(() => Date.now() + offset.current, []);
  const send = useCallback(
    (m: FxMsg) => {
      const t = token.current;
      if (!t || !viewer) return;
      fetch(`https://rest.ably.io/channels/${encodeURIComponent(`${channel(id)}:fx`)}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${btoa(t)}`, "Content-Type": "application/json", "X-Ably-ClientId": btoa(viewer) },
        body: JSON.stringify({ name: "fx", data: JSON.stringify(m) }),
      }).catch(() => {});
    },
    [id, viewer],
  );
  const listen = useCallback((cb: (from: string, m: FxMsg) => void) => {
    heard.current.add(cb);
    return () => void heard.current.delete(cb);
  }, []);
  const fx: Fx = { on: live, send, listen };

  return { view, missing, live, join, ready, rematch, play, refresh, serverNow, fx };
}

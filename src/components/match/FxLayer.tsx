"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { prefersReduced } from "@/components/battle/fx";
import type { FieldHandle } from "@/components/battle/GlyphField";
import type { MatchView, Side } from "@/lib/match/engine";
import { EMOJIS, createGate, pointIn, spotOf, type Emoji, type FxMsg, type Zone } from "@/lib/match/fx";
import { Icon } from "@/components/ui/Sprite";
import { sound } from "@/lib/sfx";
import type { Fx } from "./useMatch";

const CROWD_MAX = 8;
const GLYPHS = ["{", "}", "<", ">", "/", "=", ":", "#"];
const WAIT_S = { player: 1.5, crowd: 3 };
const IDLE_MS = 3000;
const SEND_MS = { player: 200, crowd: 1000 };
const MUTE = "devdeck:mute-crowd";

type Cursor = { who: string; x: number; y: number; player: boolean; at: number; since: number; taps: number };
type Burst = { id: number; x: number; y: number; player: boolean; who: string; e?: Emoji; dx: number; rot: number };

const face = (who: string, url?: string) => (url ? `${url}${url.includes("?") ? "&" : "?"}s=48` : `https://github.com/${encodeURIComponent(who)}.png?size=48`);

const muteSubs = new Set<() => void>();
const readMute = () => localStorage.getItem(MUTE) === "1";
const subMute = (cb: () => void) => {
  muteSubs.add(cb);
  return () => void muteSubs.delete(cb);
};
const setMute = (on: boolean) => {
  localStorage.setItem(MUTE, on ? "1" : "0");
  muteSubs.forEach((f) => f());
};

const at = (x: number, y: number) => ({ getBoundingClientRect: () => new DOMRect(x, y, 0, 0) }) as unknown as Element;

const zoneEls = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>("[data-fx]"));

// Ângulo, alcance, giro e atraso variam por faísca para o estouro não sair em roda perfeita.
function spark(id: number, i: number, n: number, player: boolean) {
  const k = (id * 31 + i * 53) % 97;
  const a = ((i + (k % 40) / 100) / n) * Math.PI * 2 + id;
  const d = (player ? 38 : 22) + (k % (player ? 28 : 12));
  return {
    "--x": `${Math.round(Math.cos(a) * d)}px`,
    "--y": `${Math.round(Math.sin(a) * d)}px`,
    "--spin": `${(k % 2 ? 1 : -1) * (40 + k)}deg`,
    "--size": `${0.75 + (k % 6) / 12}`,
    animationDelay: `${k % 45}ms`,
  } as CSSProperties;
}

// A plateia reage ao lado da mesa, onde não cobre mão, cartas nem relógio.
function side(root: HTMLElement, right: boolean) {
  const r = (root.querySelector('[data-fx^="seat-"]') ?? root).getBoundingClientRect();
  const x = right ? Math.min(innerWidth - 40, r.right + 48) : Math.max(40, r.left - 48);
  return { x, y: Math.min(innerHeight - 60, root.getBoundingClientRect().bottom - 60) };
}

// Sobre a própria mão o cursor fica parado no assento, para não entregar a carta escolhida.
function spotAt(root: HTMLElement, you: Side | null, x: number, y: number, target: EventTarget | null) {
  if (you && target instanceof Element && target.closest("[data-fx-hand]")) return { z: `seat-${you}` as Zone, x: 0.5, y: 0.5 };
  const zones: [Zone, DOMRect][] = [["table", root.getBoundingClientRect()], ...zoneEls(root).map((el) => [el.dataset.fx as Zone, el.getBoundingClientRect()] as [Zone, DOMRect])];
  return spotOf(zones, x, y, you ?? "a");
}

export function FxLayer({ view: v, viewer, fx, table, field }: { view: MatchView; viewer: string | null; fx: Fx; table: RefObject<HTMLElement | null>; field: RefObject<FieldHandle | null> }) {
  const bottom: Side = v.you ?? "a";
  const [cursors, setCursors] = useState<Cursor[]>([]);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const muted = useSyncExternalStore(subMute, readMute, () => false);
  const gate = useRef(createGate());
  const [sent, setSent] = useState(0);
  const mine = useRef<{ x: number; y: number } | null>(null);
  const n = useRef(0);
  const logins = [v.players.a.login, v.players.b?.login].map((l) => l?.toLowerCase());
  const isPlayer = (who: string) => logins.includes(who.toLowerCase());
  const { listen, send } = fx;

  const burst = useCallback((b: Omit<Burst, "id" | "dx" | "rot">) => {
    const id = ++n.current;
    // Espalha sem sorteio: duas figurinhas seguidas nunca caem no mesmo lugar.
    const dx = ((id * 47) % 121) - 60;
    setBursts((list) => [...list.slice(-23), { ...b, id, dx, rot: dx / 4 }]);
    setTimeout(() => setBursts((list) => list.filter((x) => x.id !== id)), b.e ? 2300 : 900);
  }, []);

  const place = (m: FxMsg) => {
    const root = table.current;
    if (!root) return null;
    const el = m.z === "table" ? root : root.querySelector<HTMLElement>(`[data-fx="${m.z}"]`);
    if (!el) return null;
    return pointIn(el.getBoundingClientRect(), m, bottom);
  };

  const show = (who: string, m: FxMsg) => {
    const player = isPlayer(who);
    if (!player && muted) return;
    if (m.k !== "move" && !gate.current(who, m.k, player)) return;
    const p = place(m);
    if (!p) return;
    if (m.k === "emoji") {
      burst({ ...(player ? p : side(table.current!, n.current % 2 === 0)), player, who, e: m.e });
      if (player) sound.play("tap");
      return;
    }
    if (m.k === "click" && !prefersReduced()) {
      burst({ ...p, player, who });
      if (player) field.current?.pulseFrom(at(p.x, p.y), 0.6);
    }
    const now = Date.now();
    setCursors((list) => {
      const old = list.find((c) => c.who === who);
      // Toque não tem cursor: clique só move o de quem já estava com o mouse na mesa.
      if (m.k === "click" && !old) return list;
      return [...list.filter((c) => c.who !== who), { who, x: p.x, y: p.y, player, at: now, since: old?.since ?? now, taps: (old?.taps ?? 0) + (m.k === "click" ? 1 : 0) }];
    });
  };

  const latest = useRef(show);
  useEffect(() => {
    latest.current = show;
  });

  useEffect(() => listen((who, m) => who.toLowerCase() !== viewer?.toLowerCase() && latest.current(who, m)), [listen, viewer]);

  useEffect(() => {
    const t = setInterval(() => setCursors((list) => (list.some((c) => Date.now() - c.at > IDLE_MS) ? list.filter((c) => Date.now() - c.at <= IDLE_MS) : list)), 500);
    return () => clearInterval(t);
  }, []);

  const you = v.you;
  const player = !!you;

  useEffect(() => {
    const root = table.current;
    if (!root || !viewer) return;
    let sent = 0;
    const move = (e: PointerEvent) => {
      mine.current = { x: e.clientX, y: e.clientY };
      if (e.pointerType !== "mouse" || Date.now() - sent < SEND_MS[player ? "player" : "crowd"]) return;
      const s = spotAt(root, you, e.clientX, e.clientY, e.target);
      if (!s) return;
      sent = Date.now();
      send({ k: "move", ...s });
    };
    const down = (e: PointerEvent) => {
      mine.current = { x: e.clientX, y: e.clientY };
      const s = spotAt(root, you, e.clientX, e.clientY, e.target);
      if (!s || !gate.current("eu", "click", player)) return;
      if (!prefersReduced()) {
        burst({ x: e.clientX, y: e.clientY, player, who: viewer });
        if (player) field.current?.pulseFrom(at(e.clientX, e.clientY), 0.55);
      }
      send({ k: "click", ...s });
    };
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerdown", down);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerdown", down);
    };
  }, [table, viewer, you, player, send, burst, field]);

  const react = (emoji: Emoji) => {
    const root = table.current;
    if (!root || !viewer || !gate.current("eu", "emoji", player)) return;
    const r = root.getBoundingClientRect();
    const from = mine.current ?? { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    setSent((s) => s + 1);
    const s = spotAt(root, you, from.x, from.y, null) ?? { z: "center" as Zone, x: 0.5, y: 0.5 };
    burst({ ...(player ? from : side(root, true)), player, who: viewer, e: emoji });
    sound.play("tap");
    send({ k: "emoji", e: emoji, ...s });
  };

  useEffect(() => {
    if (!viewer) return;
    const key = (e: KeyboardEvent) => {
      const emoji = EMOJIS[Number(e.key) - 1];
      if (!emoji || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest("input, textarea")) return;
      react(emoji);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const crowd = cursors.filter((c) => !c.player).slice(-CROWD_MAX);
  const shown = [...crowd, ...cursors.filter((c) => c.player)];

  const avatar = (who: string) => face(who, Object.values(v.players).find((p) => p?.login.toLowerCase() === who.toLowerCase())?.avatarUrl ?? undefined);

  return (
    <>
      <div className="fx-bar">
        {viewer ? (
          <div className="fx-emojis" role="group" aria-label="Reagir">
            {EMOJIS.map((e, i) => (
              <button key={e} type="button" onClick={() => react(e)} aria-label={`Reagir com ${e}`} style={{ "--i": i } as CSSProperties}>
                <span aria-hidden="true">{e}</span>
                <kbd aria-hidden="true">{i + 1}</kbd>
                {sent > 0 && <i key={sent} aria-hidden="true" style={{ animationDuration: `${WAIT_S[player ? "player" : "crowd"]}s` }} />}
              </button>
            ))}
          </div>
        ) : (
          <Link className="fx-login" href={`/auth/github?next=/match/${v.id}`}>
            Entre para reagir
          </Link>
        )}
        <button type="button" className="fx-mute" aria-pressed={muted} aria-label="Silenciar plateia" onClick={() => setMute(!muted)}>
          <Icon name={muted ? "mute" : "sound"} />
          {muted ? "muda" : "plateia"}
        </button>
      </div>
      <div className="fx-layer" aria-hidden="true">
        {shown.map((c) => (
          <div key={c.who} className={`fx-cursor ${c.player ? "is-player" : "is-crowd"}`} style={{ translate: `${c.x}px ${c.y}px` }} data-who={c.who}>
            <span key={c.taps} className={c.taps ? "fx-body is-tap" : "fx-body"}>
              {c.player && <i />}
              <span className="fx-tag">
                {/* eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno */}
                <img src={avatar(c.who)} alt="" width={c.player ? 22 : 24} height={c.player ? 22 : 24} />
                {(c.player || c.at - c.since < 2000) && <b>@{c.who}</b>}
              </span>
            </span>
          </div>
        ))}
        {bursts.map((b) =>
          b.e ? (
            <div key={b.id} className={`fx-emoji ${b.player ? "is-player" : "is-crowd"}`} style={{ left: b.x, top: b.y, "--dx": `${b.dx}px`, "--rot": `${b.rot}deg` } as CSSProperties}>
              <span>{b.e}</span>
              <small>@{b.who}</small>
            </div>
          ) : (
            <div key={b.id} className={`fx-pop ${b.player ? "is-player" : "is-crowd"}`} style={{ left: b.x, top: b.y }}>
              <i />
              {GLYPHS.slice(0, b.player ? 8 : 5).map((g, i, all) => (
                <span key={g} style={spark(b.id, i, all.length, b.player)}>
                  {g}
                </span>
              ))}
            </div>
          ),
        )}
      </div>
    </>
  );
}

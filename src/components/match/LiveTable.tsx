"use client";

import Link from "next/link";
import { Fragment, use, useEffect, useRef, useState, useSyncExternalStore, ViewTransition, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { MatchView, PlayerView, RoundLog, Side } from "@/lib/match/engine";
import { ELEMENTS, type Element, type LiveCard } from "@/lib/rules/match";
import { GlyphField, type FieldHandle } from "@/components/battle/GlyphField";
import { prefersReduced, useTyped } from "@/components/battle/fx";
import { CardBack } from "@/components/duel/Seats";
import { Icon } from "@/components/ui/Sprite";
import { CodeTiles } from "./CodeTiles";
import { sound } from "@/lib/sfx";
import { Cycle, cardLabel, EL_NAME, EL_VERB, ElIcon, langName, LiveCardBack, LiveCardFace } from "./LiveCardView";
import { FxLayer } from "./FxLayer";
import { useCreate } from "./MatchActions";
import { markShown, seated, shownRecently, sitting, stood, untilSeated } from "./sitting";
import { useMatch, type Fx } from "./useMatch";

const other = (s: Side): Side => (s === "a" ? "b" : "a");
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const ROUND_S = 15;
const READY_S = 30;
const noop = () => () => {};

type Cell = LiveCard & { n: number };
type Need = { e: Element; kind: "el" | "lang" };

function lines(kept: LiveCard[]) {
  const rows = ELEMENTS.map((e) => {
    const cells: Cell[] = [];
    for (const c of kept.filter((k) => k.element === e)) {
      const f = cells.find((x) => x.lang === c.lang);
      if (f) f.n++;
      else cells.push({ ...c, n: 1 });
    }
    return { e, cells: cells.slice(0, 3) };
  });
  const need: Need[] = [];
  if (rows.filter((r) => r.cells.length).length === 2) rows.filter((r) => !r.cells.length).forEach((r) => need.push({ e: r.e, kind: "el" }));
  rows.filter((r) => r.cells.length === 2).forEach((r) => need.push({ e: r.e, kind: "lang" }));
  return { rows, need, column: rows.every((r) => r.cells.length > 0) };
}

const needText = (need: Need[]) =>
  need.length ? `Falta ${need.map((n) => (n.kind === "el" ? EL_NAME[n.e] : `${EL_NAME[n.e]} de outra linguagem`)).join(" ou ")}` : "";

function narrate(r: RoundLog, p: MatchView["players"]): string {
  const at = (s: Side) => `@${p[s]!.login}`;
  const late = (["a", "b"] as const).filter((s) => r.auto[s]).map((s) => `${at(s)} ficou sem tempo. `).join("");
  if (r.winner === "empate") return `${late}${cap(EL_NAME[r.a.element])} ${r.a.value} contra ${EL_NAME[r.b.element]} ${r.b.value}. Ninguém guarda`;
  const w = r[r.winner], l = r[other(r.winner)];
  const hit = w.element !== l.element ? `${cap(EL_NAME[w.element])} ${EL_VERB[w.element]} ${EL_NAME[l.element]}!` : `${cap(EL_NAME[w.element])} ${w.value} passa por cima do ${l.value}!`;
  return `${late}${hit} ${at(r.winner)} guarda ${EL_NAME[w.element]} ${w.value}`;
}

function ending(v: MatchView): string {
  if (v.endedBy === "baralho") return "Acabaram os baralhos";
  if (!v.winner || v.winner === "empate") return "";
  if (v.endedBy === "wo") return `W.O.: @${v.players[other(v.winner)]!.login} saiu da mesa`;
  const { rows, column } = lines(v.players[v.winner]!.kept);
  if (column) return "Combinação: três elementos";
  const row = rows.find((r) => r.cells.length === 3);
  return row ? `Combinação: ${EL_NAME[row.e]} em três linguagens` : "Combinação";
}

function useServerClock(active: boolean, serverNow: () => number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(serverNow());
    const t = setInterval(tick, 200);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(t);
      clearTimeout(first);
    };
  }, [active, serverNow]);
  return now;
}

export function LiveTable({ id, viewer, canLogin }: { id: string; viewer: string | null; canLogin: boolean }) {
  const [early] = useState(untilSeated);
  if (early) use(early);
  const m = useMatch(id, viewer);
  const [watching, setWatching] = useState(false);
  const v = m.view;
  const wait = untilSeated();
  const [, landed] = useState(0);
  useEffect(() => {
    let on = true;
    wait?.then(() => on && landed((n) => n + 1));
    return () => {
      on = false;
    };
  }, [wait]);
  const loaded = (!!v || m.missing) && !wait;
  useEffect(() => {
    if (loaded) stood();
  }, [loaded]);
  if (!loaded) return <TableShell me={viewer} />;
  if (m.missing) return <Closed viewer={viewer} />;
  if (!v) return null;
  if (v.status === "expirada") return <Closed viewer={viewer} host={v.players.a.login} />;
  if (v.status === "aberta") {
    if (v.you === "a") return <HostWaiting id={id} host={v.players.a.login} code={v.code} />;
    if (watching) return <Watching host={v.players.a.login} />;
    const watch = () => setWatching(true);
    if (!viewer) return <SignIn id={id} host={v.players.a.login} canLogin={canLogin} watch={watch} />;
    return <Accept host={v.players.a.login} viewer={viewer} join={m.join} watch={watch} />;
  }
  if (!v.you && v.mode === "treino" && v.status !== "fim") return <Closed viewer={viewer} />;
  return <Board key={`${id}:${v.game}`} view={v} viewer={viewer} fx={m.fx} play={m.play} ready={m.ready} rematch={m.rematch} serverNow={m.serverNow} />;
}

function Sit({ on = true, children }: { on?: boolean; children: ReactNode }) {
  return (
    <ViewTransition name={on ? "sit" : "auto"} share="sit" default="none">
      {children}
    </ViewTransition>
  );
}

function Lobby({
  host,
  guest,
  busy,
  dim,
  children,
  call,
  named,
  still = true,
}: {
  host?: string;
  guest?: string;
  busy?: boolean;
  dim?: boolean;
  children: ReactNode;
  call?: boolean;
  named?: boolean;
  still?: boolean;
}) {
  const field = useRef<FieldHandle>(null);
  const seat = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!call) return;
    const t = setInterval(() => field.current?.pulseFrom(seat.current, 0.5), 2600);
    return () => clearInterval(t);
  }, [call]);
  return (
    <div className={`mesa mesa-wait lt-lobby${dim ? " is-dim" : ""}${still ? " is-still" : ""}`}>
      <div className="mesa-set">
        <GlyphField ref={field} seed={`mesa:${host ?? ""}`} />
        <Sit on={!!named}>
          <div className="seat seat-a">
            <CardBack login={host} />
          </div>
        </Sit>
        <div className="mesa-center wait-msg">{children}</div>
        <div className="seat seat-b" ref={seat}>
          <CardBack busy={busy} login={guest} />
        </div>
      </div>
    </div>
  );
}

function Head({ children, sub, aside }: { children: ReactNode; sub: string; aside?: ReactNode }) {
  return (
    <header className="b-head lt-head">
      <h1>{children}</h1>
      <p className="lt-sub">{sub}</p>
      {aside}
    </header>
  );
}

function HostWaiting({ id, host, code }: { id: string; host: string; code: string | null }) {
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  const url = `${origin}/match/${id}`;
  const [copied, setCopied] = useState<string | null>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "leaving">("idle");
  const copyTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => copyTimers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (code) sound.play("deal", `code:${code}`);
  }, [code]);
  return (
    <>
      <Head sub="Desafio ao vivo. Conta no cartel">Mesa de @{host}</Head>
      <Lobby host={host} busy call named>
        <h2 className="pm-title">Esperando oponente</h2>
        {code && (
          <button
            type="button"
            className="lt-code"
            aria-label={`Código da mesa ${code.split("").join(" ")}. Copiar`}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                sound.play("on");
                copyTimers.current.forEach(clearTimeout);
                setCopy("copied");
                copyTimers.current = [setTimeout(() => setCopy("leaving"), 1600), setTimeout(() => setCopy("idle"), 2300)];
              } catch {}
            }}
          >
            <small key={String(copy === "copied")} className={copy === "idle" ? undefined : "lt-code-swap"}>
              {copy === "copied" ? "Código copiado" : "Código"}
            </small>
            <CodeTiles chars={code} state={copy} deal />
          </button>
        )}
        <div className="lt-link">
          <input readOnly value={url} aria-label="Link da mesa" onFocus={(e) => e.currentTarget.select()} />
          <button
            className="btn"
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied("Copiado");
              } catch {
                setCopied("Copie do campo");
              }
              setTimeout(() => setCopied(null), 2000);
            }}
          >
            <Icon name={copied === "Copiado" ? "check" : "copy"} />
            {copied ?? "Copiar"}
          </button>
        </div>
        <p className="df-hint">Mande o link ou o código para outro dev. A mesa fecha se você sair desta página</p>
      </Lobby>
    </>
  );
}

function Watching({ host }: { host: string }) {
  return (
    <>
      <Head sub="Você está assistindo">Mesa de @{host}</Head>
      <Lobby host={host} busy call>
        <h2 className="pm-title">Esperando oponente</h2>
      </Lobby>
    </>
  );
}

function WatchButton({ watch }: { watch: () => void }) {
  return (
    <button className="btn btn-quiet" type="button" onClick={watch}>
      Só assistir
    </button>
  );
}

function SignIn({ id, host, canLogin, watch }: { id: string; host: string; canLogin: boolean; watch: () => void }) {
  return (
    <>
      <Head sub="Desafio ao vivo">Mesa de @{host}</Head>
      <Lobby host={host}>
        <h2 className="pm-title">Entre para lutar</h2>
        <p className="df-hint">@{host} está esperando na mesa</p>
        {canLogin ? (
          <a className="btn btn-light" href={`/auth/github?next=${encodeURIComponent(`/match/${id}`)}`}>
            <Icon name="github" />
            Entrar com GitHub
          </a>
        ) : (
          <p className="df-hint">Login indisponível neste servidor</p>
        )}
        <WatchButton watch={watch} />
      </Lobby>
    </>
  );
}

function Accept({ host, viewer, join, watch }: { host: string; viewer: string; join: () => Promise<{ ok: boolean; message?: string }>; watch: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Head sub="Desafio ao vivo. Conta no cartel">Mesa de @{host}</Head>
      <Lobby host={host} guest={viewer}>
        <h2 className="pm-title">@{host} chamou para uma luta</h2>
        <p className="df-hint">Cinco cartas na mão, 15 segundos por rodada</p>
        <button
          className="btn btn-light"
          type="button"
          disabled={pending}
          aria-busy={pending || undefined}
          onClick={async () => {
            setPending(true);
            const r = await join();
            if (!r.ok) {
              setError(r.message ?? "Falha ao entrar");
              setPending(false);
            }
          }}
        >
          <Icon name="swords" />
          {pending ? "Sentando à mesa" : "Aceitar luta"}
        </button>
        {!pending && <WatchButton watch={watch} />}
        {error && (
          <p className="df-error" role="alert">
            {error}
          </p>
        )}
      </Lobby>
    </>
  );
}

function Closed({ viewer, host }: { viewer: string | null; host?: string }) {
  const { create, pending, error } = useCreate();
  return (
    <>
      <Head sub="Quem criou saiu ou a mesa expirou">Mesa fechada</Head>
      <Lobby host={host} dim>
        <h2 className="pm-title">Mesa fechada</h2>
        <div className="lt-actions">
          {viewer && (
            <button className="btn btn-light" type="button" disabled={pending} onClick={() => create({ mode: "desafio" })}>
              <Icon name="swords" />
              Criar mesa
            </button>
          )}
          <Link className="btn btn-quiet" href="/battle">
            Voltar às batalhas
          </Link>
        </div>
        {error && <p className="df-error">{error}</p>}
      </Lobby>
    </>
  );
}

export function TableShell({ me }: { me?: string | null }) {
  const sit = useSyncExternalStore(noop, sitting, () => null);
  const [still] = useState(shownRecently);
  useEffect(() => {
    markShown();
    if (sit) seated(sit);
  }, [sit]);
  const login = sit ? (me ?? sit.me) : undefined;
  if (sit?.mode === "treino") return <TrainShell me={login} them={sit.them} named={!still} />;
  return (
    <div className={`lt-shell${sit ? " is-arriving" : ""}`}>
      <Head sub={sit ? "Desafio ao vivo. Conta no cartel" : "\u00a0"}>{login ? `Mesa de @${login}` : "Mesa"}</Head>
      <Lobby host={login} named={!!sit && !still} still={still || !!sit}>
        {sit && <h2 className="pm-title">Montando a mesa</h2>}
      </Lobby>
    </div>
  );
}

function BlankSeat({ login, label, top }: { login?: string; label: string; top?: boolean }) {
  return (
    <div className={`lt-seat ${top ? "lt-seat-b lt-them" : "lt-seat-a lt-you"}`}>
      <div className="lt-who">
        <span className="lt-ava">{login?.[0] ?? ""}</span>
        <div>
          <strong>{login ? `@${login}` : label}</strong>
          <small>{label}</small>
        </div>
      </div>
      {top && <div className="lt-backs" />}
      <div className="lt-pile">
        <div className="pile" aria-hidden="true">
          {ELEMENTS.map((e) => (
            <div key={e} className="pile-row" data-el={e}>
              <ElIcon el={e} className="pile-el" />
              {[0, 1, 2].map((i) => (
                <span key={i} className="pile-cell" />
              ))}
            </div>
          ))}
        </div>
        <p className="lt-need rule" aria-hidden="true">
          {top ? "\u00a0" : "três elementos, ou um elemento em três linguagens"}
        </p>
      </div>
    </div>
  );
}

function TrainShell({ me, them, named }: { me?: string; them?: string; named: boolean }) {
  return (
    <div className="lt-shell is-arriving">
      <Head sub="Treino contra o computador. Não conta no cartel" aside={<Cycle />}>
        {me ? (
          <>
            @{me} <span>contra</span> @{them}
          </>
        ) : (
          <>
            Treino <span>contra</span> @{them}
          </>
        )}
      </Head>
      <section className="lt lt-contagem" aria-label="Mesa" aria-busy="true">
        <div className="lt-set">
          <GlyphField seed={`treino:${them ?? ""}`} className="field lt-field" />
          <BlankSeat login={them} label="computador" top />
          <div className="lt-arena">
            <div className="lt-slot lt-slot-them">
              <span className="lt-slot-label">@{them}</span>
            </div>
            <div className="lt-mid">
              <p className="lt-shell-msg">Embaralhando</p>
            </div>
            <div className="lt-slot lt-slot-me">
              <span className="lt-slot-label">você</span>
            </div>
          </div>
          <div className="lt-say" />
          <Sit on={named}>
            <BlankSeat login={me} label="você" />
          </Sit>
        </div>
      </section>
    </div>
  );
}

type Reveal = { n: number; step: number; fly: { dx: number; dy: number } | null };

function Board({ view: v, viewer, fx, play, ready, rematch, serverNow }: { view: MatchView; viewer: string | null; fx: Fx; rematch: () => Promise<{ ok: boolean; message?: string }>; play: (card: string, round: number) => Promise<{ ok: boolean; message?: string }>; ready: () => Promise<{ ok: boolean; message?: string }>; serverNow: () => number }) {
  const me: Side = v.you ?? "a";
  const them = other(me);
  const P = v.players;
  const field = useRef<FieldHandle>(null);
  const table = useRef<HTMLElement>(null);
  const has = (s: Side) => (!v.you ? v.played[s] : s === me ? !!v.youPlayed : v.theyPlayed);
  const reacting = v.mode === "desafio" && fx.on;
  const clash = useRef<HTMLDivElement>(null);
  const piles = { a: useRef<HTMLDivElement>(null), b: useRef<HTMLDivElement>(null) };
  const slots = { a: useRef<HTMLDivElement>(null), b: useRef<HTMLDivElement>(null) };
  const [pending, setPending] = useState<LiveCard | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [seen, setSeen] = useState(v.rounds.length);
  const [rev, setRev] = useState<Reveal | null>(null);
  const [said, setSaid] = useState<string>(() => (v.rounds.length ? narrate(v.rounds[v.rounds.length - 1], P) : ""));
  const [live] = useState(() => v.status !== "fim");

  if (v.rounds.length !== seen) {
    setSeen(v.rounds.length);
    if (v.rounds.length > seen) setRev({ n: v.rounds.length, step: 0, fly: null });
  }

  const round = rev ? v.rounds[rev.n - 1] : null;
  const step = rev?.step ?? 4;

  useEffect(() => {
    if (!rev || rev.step !== 0) return;
    const r = v.rounds[rev.n - 1];
    const reduced = prefersReduced();
    const winner = r.winner;
    const at = (ms: number, f: () => void) => setTimeout(f, ms);
    const go = (s: number) => setRev((x) => (x && x.n === rev.n ? { ...x, step: Math.max(x.step, s) } : x));
    const power = winner === "empate" ? 0.35 : r.a.element !== r.b.element ? 1.05 : 0.5 + Math.min(0.5, Math.abs(r.a.value - r.b.value) * 0.08);
    const key = `${v.id}:r${rev.n}`;
    const verdict = () => sound.play(winner === "empate" ? "tie" : !v.you || winner === me ? "win" : "lose", `${key}:w`);
    const timers = reduced
      ? [at(0, () => { go(2); setSaid(narrate(r, P)); sound.play("reveal", key); verdict(); }), at(1400, () => go(4))]
      : [
          at(280, () => {
            go(1);
            sound.play("reveal", key);
          }),
          at(820, () => {
            go(2);
            setSaid(narrate(r, P));
            verdict();
            const push = winner === "empate" ? 0 : winner === me ? -1 : 1;
            field.current?.pulseFrom(clash.current, power, { push: push as -1 | 0 | 1 });
          }),
          at(1900, () => {
            if (winner !== "empate") {
              const from = slots[winner].current?.getBoundingClientRect();
              const to = piles[winner].current?.getBoundingClientRect();
              if (from && to) {
                const fly = { dx: to.left + to.width / 2 - (from.left + from.width / 2), dy: to.top + to.height / 2 - (from.top + from.height / 2) };
                setRev((x) => (x && x.n === rev.n ? { ...x, step: 3, fly } : x));
                sound.play("take", `${key}:t`);
                return;
              }
            }
            go(3);
          }),
          at(2500, () => go(4)),
        ];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a revelação roda uma vez por rodada
  }, [rev?.n]);

  const revealing = !!rev && step < 4;
  const over = v.status === "fim" && !revealing;

  useEffect(() => {
    if (!over) return;
    const t = setTimeout(() => {
      if (v.winner && v.winner !== "empate") field.current?.pulseFrom(piles[v.winner].current, 1.3, { gold: true });
      else field.current?.pulseFrom(clash.current, 0.7);
      if (live) sound.play(!v.winner || v.winner === "empate" ? "draw" : !v.you || v.winner === me ? "victory" : "defeat", `${v.id}:fim`);
    }, 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só no fim
  }, [over]);

  const theyPlayed = has(them);
  const watchedPlayed = !v.you && v.played[me];
  useEffect(() => {
    if (!watchedPlayed) return;
    field.current?.pulseFrom(slots[me].current, 0.4);
    sound.play("drop", `${v.id}:w${v.rounds.length}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando quem está embaixo baixa a carta
  }, [watchedPlayed]);
  useEffect(() => {
    if (!theyPlayed) return;
    field.current?.pulseFrom(slots[them].current, 0.4);
    sound.play("drop", `${v.id}:o${v.rounds.length}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando o oponente baixa a carta
  }, [theyPlayed]);

  const ticking = v.status === "contagem" || v.status === "jogando";
  const now = useServerClock(ticking, serverNow);

  const keptShown = (s: Side) => {
    const k = P[s]!.kept;
    return revealing && round && round.winner === s && rev!.n === v.rounds.length ? k.slice(0, -1) : k;
  };
  const fresh = !revealing && rev && round && round.winner !== "empate" ? round[round.winner].id : null;

  const myPlayed = pending ?? v.youPlayed;
  const hand = v.hand.filter((c) => c.id !== myPlayed?.id);
  const expired = v.status === "jogando" && !!v.roundEndsAt && !!now && now >= v.roundEndsAt;
  const can = v.status === "jogando" && !!v.you && !myPlayed && !expired && (!rev || step >= 3);

  async function onPlay(c: LiveCard) {
    if (!can) return;
    setPending(c);
    setMsg(null);
    sound.play("play");
    field.current?.pulseFrom(slots[me].current, 0.4);
    const r = await play(c.id, v.rounds.length);
    setPending(null);
    if (!r.ok) {
      setMsg(r.message ?? "Falha na jogada");
      setTimeout(() => setMsg(null), 2500);
    }
  }

  const left = (t: number | null) => (t && now ? Math.max(0, Math.ceil((t - now) / 1000)) : null);
  const countdown = v.status === "contagem" && v.startsAt ? (left(v.startsAt) ?? 3) : null;
  const waiting = v.status === "contagem" && !v.startsAt ? v.ready : null;
  const [readying, setReadying] = useState(false);
  const imReady = !!waiting && (waiting[me] || readying);
  const theyReady = !!waiting?.[them];
  const readySecs = waiting ? (left(v.readyEndsAt) ?? READY_S) : null;
  const readyBtn = useRef<HTMLButtonElement>(null);
  const canReady = !!waiting && !!v.you && !imReady;
  useEffect(() => {
    if (canReady) readyBtn.current?.focus({ preventScroll: true });
  }, [canReady]);
  useEffect(() => {
    if (!canReady) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || (e.target as HTMLElement)?.closest("input, textarea, button, a")) return;
      e.preventDefault();
      onReady();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  useEffect(() => {
    if (theyReady) sound.play("drop", `${v.id}:ready-them`);
  }, [theyReady, v.id]);
  async function onReady() {
    if (readying) return;
    sound.play("play", `${v.id}:ready-me`);
    setReadying(true);
    const r = await ready();
    if (!r.ok) {
      setReadying(false);
      setMsg(r.message ?? "Falha na conexão");
      setTimeout(() => setMsg(null), 2500);
    }
  }
  const secs = v.status === "jogando" ? (left(v.roundEndsAt) ?? ROUND_S) : null;
  const hot = secs !== null && secs > 0 && secs <= 5 && !((myPlayed || has(me)) && has(them));
  const roundNo = v.rounds.length;
  useEffect(() => {
    if (countdown !== null) sound.play("count", `${v.id}:c${countdown}`);
  }, [countdown, v.id]);
  const [counted, setCounted] = useState(v.status === "contagem");
  if (v.status === "contagem" && !counted) setCounted(true);
  const started = counted && v.status === "jogando";
  useEffect(() => {
    if (started) sound.play("go", `${v.id}:go`);
  }, [started, v.id]);
  useEffect(() => {
    if (hot) sound.play("tick", `${v.id}:t${roundNo}:${secs}`);
  }, [hot, secs, roundNo, v.id]);

  const res = (s: Side) => (!round || step < 2 ? "" : round.winner === "empate" ? "draw" : round.winner === s ? "won" : "lost");

  const slot = (s: Side) => {
    const mine = s === me;
    let card: LiveCard | null | undefined;
    let open = false;
    if (round && step < 4) {
      card = round[s];
      open = step >= 1;
    } else if (mine && v.you) card = myPlayed ?? undefined;
    else card = has(s) ? null : undefined;
    const fly = rev?.fly && step >= 3 && round?.winner === s ? ({ "--dx": `${rev.fly.dx}px`, "--dy": `${rev.fly.dy}px` } as CSSProperties) : undefined;
    const who = mine ? (v.you ? "você" : `@${P[s]!.login}`) : `@${P[s]!.login}`;
    const label = mine && card && !open ? `${who}: ${EL_NAME[card.element]} ${card.value}` : card === null ? `@${P[s]!.login} jogou` : who;
    const hint = v.status === "contagem" ? "" : mine && v.you ? (can ? "Escolha uma carta" : "") : v.status === "jogando" ? "escolhendo" : "";
    if (waiting) {
      const ok = mine ? imReady : theyReady;
      return (
        <div ref={slots[s]} data-fx={`slot-${s}`} className={`lt-slot lt-slot-${mine ? "me" : "them"} lt-slot-ready${ok ? " has is-ready" : ""}`}>
          {ok ? (
            <div className="lc lc-play">
              <div className="lc-in">
                <LiveCardBack />
              </div>
              <span className="lt-ok">
                <Icon name="check" />
                pronto
              </span>
            </div>
          ) : mine && v.you ? (
            <button ref={readyBtn} type="button" className="lt-ready" aria-label="Pronto" onClick={onReady} disabled={readying}>
              <b>Pronto</b>
              <small>Enter</small>
            </button>
          ) : (
            <span className="lt-slot-hint wait">esperando</span>
          )}
          <span className="lt-slot-label">{who}</span>
        </div>
      );
    }
    return (
      <div ref={slots[s]} data-fx={`slot-${s}`} className={`lt-slot lt-slot-${mine ? "me" : "them"}${card !== undefined ? " has" : ""}${open ? " open" : ""} ${res(s)}${fly ? " fly" : ""}`} style={fly}>
        {card !== undefined ? (
          <div className="lc lc-play" key={round && step < 4 ? `r${rev!.n}` : `p${v.rounds.length}`}>
            <div className="lc-in">
              <LiveCardBack />
              {card && <LiveCardFace card={card} />}
            </div>
          </div>
        ) : (
          <span className={`lt-slot-hint${(!mine || !v.you) && hint ? " wait" : ""}`}>{hint}</span>
        )}
        <span className="lt-slot-label">{label}</span>
      </div>
    );
  };

  const spoken = revealing && step < 2 ? "" : over ? `${said ? `${said}. ` : ""}${v.winner && v.winner !== "empate" ? `@${P[v.winner]!.login} vence` : "Empate"}` : said;
  const typed = useTyped(revealing && step < 2 ? "" : said);

  return (
    <>
      <Head sub={v.mode === "treino" ? "Treino contra o computador. Não conta no cartel" : v.you ? "Desafio ao vivo. Conta no cartel" : "Você está assistindo"} aside={
          <>
            <Series v={v} me={me} over={over} />
            <Cycle />
          </>
        }
      >
        @{P[me]!.login} <span>contra</span> @{P[them]!.login}
      </Head>
      <section ref={table} className={`lt lt-${v.status}${over ? " is-over" : ""}${revealing ? ` st-${step}` : ""}`} aria-label="Mesa" data-status={over ? "fim" : v.status}>
        <div className="lt-set">
          <Series v={v} me={me} over={over} side />
          <GlyphField ref={field} seed={v.id} className="field lt-field" />
          <Seat p={P[them]!} side={them} kept={keptShown(them)} fresh={fresh} win={over && v.winner === them} label={v.mode === "treino" ? "computador" : v.you ? "oponente" : "jogador"} pile={piles[them]} top played={has(them) && !revealing} />
          {over ? (
            <End v={v} me={me} rematch={rematch} />
          ) : (
            <div className="lt-arena">
              {slot(them)}
              <div className="lt-mid" ref={clash} data-fx="center">
                {waiting ? (
                  <div className="lt-timer lt-readyring" role="timer" aria-label={`${readySecs} segundos para os dois ficarem prontos`}>
                    <svg viewBox="0 0 72 72" aria-hidden="true">
                      <circle cx="36" cy="36" r="30" className="lt-timer-bg" />
                      <circle cx="36" cy="36" r="30" pathLength={100} className="lt-timer-fg" style={{ strokeDashoffset: 100 * (1 - (readySecs ?? 0) / READY_S) }} />
                    </svg>
                    <b className="tnum">{(imReady ? 1 : 0) + (theyReady ? 1 : 0)}/2</b>
                    <small aria-live="polite">{!v.you ? "esperando os dois" : imReady ? (theyReady ? "começando" : `esperando @${P[them]!.login}`) : theyReady ? `@${P[them]!.login} está pronto` : "confira sua mão"}</small>
                  </div>
                ) : countdown !== null ? (
                  <div className="lt-count" key={countdown} aria-live="assertive">
                    <small>começa em</small>
                    <b className="tnum">{countdown}</b>
                  </div>
                ) : (
                  <Timer key={v.rounds.length} secs={secs ?? ROUND_S} n={v.rounds.length + 1} paused={!!(myPlayed || has(me)) && has(them)} endsAt={v.roundEndsAt} serverNow={serverNow} />
                )}
                {msg && (
                  <p className="lt-msg" role="alert">
                    {msg}
                  </p>
                )}
              </div>
              {slot(me)}
            </div>
          )}
          <div className="lt-say" onClick={typed.finish}>
            <p aria-hidden="true">
              {typed.shown}
              {!typed.done && <span className="caret" />}
            </p>
            <p className="sr-only" aria-live="polite">
              {spoken}
            </p>
          </div>
          <Sit on={!!v.you}>
            <Seat p={P[me]!} side={me} kept={keptShown(me)} fresh={fresh} win={over && v.winner === me} label={v.you ? "você" : "jogador"} pile={piles[me]} fan={!v.you} played={!v.you && has(me) && !revealing} />
          </Sit>
          {!over && v.you && <Hand cards={hand} can={can} onPlay={onPlay} />}
        </div>
      </section>
      {reacting && <FxLayer view={v} viewer={viewer} fx={fx} table={table} field={field} />}
    </>
  );
}

function Timer({ secs, n, paused, endsAt, serverNow }: { secs: number; n: number; paused: boolean; endsAt: number | null; serverNow: () => number }) {
  const [delay] = useState(() => (endsAt ? Math.max(-ROUND_S * 1000, Math.min(0, endsAt - serverNow() - ROUND_S * 1000)) : 0));
  return (
    <div className={`lt-timer${secs <= 5 && !paused ? " hot" : ""}${paused ? " paused" : ""}`} role="timer" aria-label={`Rodada ${n}, ${secs} segundos`}>
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r="30" className="lt-timer-bg" />
        <circle
          cx="36"
          cy="36"
          r="30"
          pathLength={100}
          className="lt-timer-fg"
          style={{ strokeDashoffset: 100 * (1 - secs / ROUND_S), "--round": `${ROUND_S}s`, "--delay": `${delay}ms` } as CSSProperties}
        />
      </svg>
      <b className="tnum">{secs}</b>
      <small>rodada {n}</small>
    </div>
  );
}

function Seat({
  p,
  side,
  kept,
  fresh,
  win,
  label,
  pile,
  top,
  fan,
  played,
}: {
  p: PlayerView;
  side: Side;
  kept: LiveCard[];
  fresh: string | null;
  win: boolean;
  label: string;
  pile: RefObject<HTMLDivElement | null>;
  top?: boolean;
  fan?: boolean;
  played?: boolean;
}) {
  const { rows, need, column } = lines(kept);
  const hot = (e: Element, i: number) => need.some((n) => n.e === e && (n.kind === "el" ? i === 0 : i === 2));
  const gold = (cells: number, i: number) => win && ((column && i === 0) || cells === 3);
  const backs = Math.max(0, p.handCount - (played ? 1 : 0));
  const said = rows
    .filter((r) => r.cells.length)
    .map((r) => `${EL_NAME[r.e]} em ${r.cells.map((c) => langName(c.lang)).join(", ")}`)
    .join("; ");
  return (
    <div data-fx={`seat-${side}`} className={`lt-seat lt-seat-${side} ${top ? "lt-them" : "lt-you"}${fan ? " has-backs" : ""}${need.length ? " is-near" : ""}${win ? " win" : ""}`}>
      <div className="lt-who">
        {p.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno
          <img src={`${p.avatarUrl}${p.avatarUrl.includes("?") ? "&" : "?"}s=80`} alt="" width={40} height={40} />
        ) : (
          <span className="lt-ava">{p.login[0]}</span>
        )}
        <div>
          <strong>@{p.login}</strong>
          <small>
            {label} · ovr {p.ovr} · baralho {p.deckCount}
          </small>
        </div>
      </div>
      {(top || fan) && (
        <div className="lt-backs" aria-label={`${backs} cartas na mão de @${p.login}`}>
          {Array.from({ length: backs }, (_, i) => (
            <span key={i} className="lt-backs-c" style={{ "--fan": `${(i - (backs - 1) / 2) * 6}deg` } as CSSProperties} />
          ))}
        </div>
      )}
      <div className="lt-pile" ref={pile}>
        <div className="pile" role="img" aria-label={`Guardadas de @${p.login}: ${said || "nenhuma"}${need.length ? `. ${needText(need)}` : ""}`}>
          {rows.map((r) => (
            <div key={r.e} className="pile-row" data-el={r.e}>
              <ElIcon el={r.e} className="pile-el" />
              {[0, 1, 2].map((i) => {
                const c = r.cells[i];
                return (
                  <span
                    key={i}
                    className={`pile-cell${c ? " on" : ""}${!c && hot(r.e, i) ? " hot" : ""}${c && gold(r.cells.length, i) ? " gold" : ""}${c && c.id === fresh ? " fresh" : ""}`}
                    style={c ? ({ "--lang": c.color } as CSSProperties) : undefined}
                    title={c ? `${EL_NAME[c.element]} em ${langName(c.lang)}` : undefined}
                  >
                    {c && (
                      <>
                        <i />
                        <span>{langName(c.lang)}</span>
                        {c.n > 1 && <small>×{c.n}</small>}
                      </>
                    )}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <p className={`lt-need${need.length ? "" : " rule"}`} aria-hidden="true">
          {need.length ? (
            <>
              <span className="lt-near">a uma carta</span> {needText(need).toLowerCase()}
            </>
          ) : top ? (
            "\u00a0"
          ) : (
            "três elementos, ou um elemento em três linguagens"
          )}
        </p>
      </div>
    </div>
  );
}

function Hand({ cards, can, onPlay }: { cards: LiveCard[]; can: boolean; onPlay: (c: LiveCard) => void }) {
  const [focus, setFocus] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const f = Math.min(focus, cards.length - 1);
  const move = (i: number) => {
    const n = (i + cards.length) % cards.length;
    setFocus(n);
    refs.current[n]?.focus();
  };
  return (
    <div
      data-fx-hand
      className={`lt-hand${can ? " can" : ""}`}
      role="group"
      aria-label={can ? "Sua mão. Setas escolhem, Enter joga" : "Sua mão"}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") move(f + 1);
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") move(f - 1);
        else if (e.key === "Home") move(0);
        else if (e.key === "End") move(cards.length - 1);
        else return;
        e.preventDefault();
      }}
    >
      {cards.map((c, i) => (
        <button
          key={c.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          className="lc lc-hand"
          data-id={c.id}
          data-sfx
          tabIndex={i === f ? 0 : -1}
          aria-disabled={!can || undefined}
          aria-label={`Jogar ${cardLabel(c)}`}
          onFocus={() => setFocus(i)}
          onClick={() => onPlay(c)}
          style={{ "--i": i, "--fan": `${(i - (cards.length - 1) / 2) * 2}deg`, "--arc": `${Math.abs(i - (cards.length - 1) / 2) * 4}px` } as CSSProperties}
        >
          <LiveCardFace card={c} />
        </button>
      ))}
    </div>
  );
}

function Num({ n, ahead }: { n: number; ahead: boolean }) {
  const [shown, setShown] = useState(n);
  const [prev, setPrev] = useState<number | null>(null);
  if (n !== shown) {
    setPrev(shown);
    setShown(n);
  }
  return (
    <b className={`ser-n${ahead ? " ahead" : ""}`}>
      {prev !== null && (
        <span className="ser-out" aria-hidden="true" onAnimationEnd={() => setPrev(null)}>
          {prev}
        </span>
      )}
      <span className={prev !== null ? "ser-in" : undefined}>{n}</span>
    </b>
  );
}

function Series({ v, me, over, side = false }: { v: MatchView; me: Side; over: boolean; side?: boolean }) {
  const s = { ...v.series };
  if (v.status === "fim" && !over) {
    if (v.winner === "empate") s.e -= 1;
    else if (v.winner) s[v.winner] -= 1;
  }
  if (!s.a && !s.b && !s.e) return null;
  const lead = s.a === s.b ? null : s.a > s.b ? "a" : "b";
  const label = `Placar da mesa: @${v.players.a.login} ${s.a}, @${v.players.b!.login} ${s.b}${s.e ? `, ${s.e} ${s.e === 1 ? "empate" : "empates"}` : ""}`;
  const who = (k: Side) => {
    const p = v.players[k]!;
    return p.avatarUrl ? (
      // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno
      <img className={`ser-ava${lead === k ? " ahead" : ""}`} src={`${p.avatarUrl}${p.avatarUrl.includes("?") ? "&" : "?"}s=64`} alt="" title={`@${p.login}`} width={32} height={32} />
    ) : (
      <span className={`lt-ava ser-ava${lead === k ? " ahead" : ""}`} title={`@${p.login}`}>
        {p.login[0]}
      </span>
    );
  };
  const num = (k: Side) => <Num n={s[k]} ahead={lead === k} />;
  const mid = <span className="ser-mid">{s.e > 0 ? `${s.e} ${s.e === 1 ? "empate" : "empates"}` : "x"}</span>;
  if (!side)
    return (
      <div className="lt-series ser-head tnum" role="group" aria-label={label}>
        {who("a")}
        {num("a")}
        {mid}
        {num("b")}
        {who("b")}
      </div>
    );
  const order: Side[] = me === "a" ? ["b", "a"] : ["a", "b"];
  return (
    <div className="lt-series ser-side tnum" role="group" aria-label={label}>
      {order.map((k, i) => (
        <Fragment key={k}>
          {i === 1 && mid}
          <div className={`ser-row${lead === k ? " ahead" : ""}`}>
            {who(k)}
            <span className="ser-name">@{v.players[k]!.login}</span>
            {num(k)}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

function End({ v, me, rematch }: { v: MatchView; me: Side; rematch: () => Promise<{ ok: boolean; message?: string }> }) {
  const { create, pending, error } = useCreate();
  const live = v.mode === "desafio";
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const foe = v.players[other(me)]!.login;
  const asked = !!v.rematch?.[me] || asking;
  const theyAsked = !!v.rematch?.[other(me)];
  const w = v.winner && v.winner !== "empate" ? v.players[v.winner]! : null;
  const kept = w ? w.kept : [];
  return (
    <div className="lt-end">
      <p className="lt-end-k">
        {v.rounds.length} {v.rounds.length === 1 ? "rodada" : "rodadas"}
      </p>
      <h2 className={`lt-end-t${w ? " gold" : ""}`}>{w ? `@${w.login} vence` : "Empate"}</h2>
      <p className="lt-end-how">{ending(v)}</p>
      {w && kept.length > 0 && (
        <ul className="lt-end-cards" aria-label={`Cartas guardadas por @${w.login}`}>
          {kept.map((c) => (
            <li key={c.id} className="lc lc-mini">
              <LiveCardFace card={c} />
            </li>
          ))}
        </ul>
      )}
      <div className="lt-actions">
        {v.you && live && (
          <button
            className="btn btn-light"
            type="button"
            disabled={asked}
            aria-busy={asked || undefined}
            onClick={async () => {
              setAsking(true);
              setFailed(null);
              const r = await rematch();
              if (!r.ok) {
                setAsking(false);
                setFailed(r.message ?? "Falha na conexão");
              }
            }}
          >
            <Icon name="swords" />
            {asked ? `Esperando @${foe}` : theyAsked ? `Aceitar revanche de @${foe}` : "Revanche"}
          </button>
        )}
        {v.you && !live && (
          <button
            className="btn btn-light"
            type="button"
            disabled={pending}
            aria-busy={pending || undefined}
            onClick={() => create({ mode: "treino", opponent: foe })}
          >
            <Icon name="swords" />
            {pending ? "Montando a mesa" : "Revanche"}
          </button>
        )}
        <Link className="btn btn-quiet" href="/battle">
          Voltar às batalhas
        </Link>
      </div>
      {(error || failed) && (
        <p className="df-error" role="alert">
          {error ?? failed}
        </p>
      )}
    </div>
  );
}

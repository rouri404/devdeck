"use client";

import { useEffect, useRef, useState } from "react";
import type { CardModel, StatKey } from "@/lib/types";
import { STAT_INFO } from "@/lib/card/view";
import { bandOf } from "@/lib/rules/narration";
import { MiniCard } from "@/components/card/MiniCard";
import { Icon } from "@/components/ui/Sprite";
import { sound } from "@/lib/sfx";
import { GlyphField, type FieldHandle } from "./GlyphField";
import { prefersReduced, useCount, useReduced, useTyped } from "./fx";

export type Side = "a" | "b";
export interface Hit {
  stat: StatKey;
  base: number;
  eff: number;
  mods: string[];
}
export interface Play {
  a: Hit;
  b: Hit;
  winner: Side | "empate";
  line: string;
}
export interface Outcome {
  winner: Side | "empate";
  score: { a: number; b: number };
  how: string;
  verdict: string;
}

type Phase = "idle" | "deal" | "flip" | "count" | "lunge" | "impact" | "rest";
const ORDER: Phase[] = ["idle", "deal", "flip", "count", "lunge", "impact", "rest"];
const past = (p: Phase, q: Phase) => ORDER.indexOf(p) >= ORDER.indexOf(q);

const SHORT: Record<StatKey, string> = { poder: "pod", constancia: "const", velocidade: "vel", sinergia: "sin", versatilidade: "vers", carisma: "car" };
const NUM = ["Seis", "Cinco", "Quatro", "Três", "Duas", "Uma"];
const fmt = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const label = (r: Play, sim: boolean) => (sim ? STAT_INFO[r.a.stat].label : `${STAT_INFO[r.a.stat].label} contra ${STAT_INFO[r.b.stat].label}`);
const result = (r: Play, k: Side) => (r.winner === "empate" ? "draw" : r.winner === k ? "won" : "lost");

function timeline(r: Play) {
  const lunge = 650 + (r.a.mods.length || r.b.mods.length ? 560 : 140);
  return { flip: 300, count: 650, lunge, impact: lunge + 140, rest: lunge + 900 };
}

function PlayCard({ k, hit, ph, res }: { k: Side; hit: Hit; ph: Phase; res: string }) {
  const counting = past(ph, "count");
  const v = useCount(hit.base, hit.eff, counting && hit.eff !== hit.base);
  return (
    <div className={`play play-${k}${past(ph, "flip") ? " open" : ""}${past(ph, "impact") ? ` ${res}` : ""}`}>
      <div className="play-in">
        <div className="sc sc-back" />
        <div className="sc sc-front">
          <span className="sc-stat">{STAT_INFO[hit.stat].label}</span>
          <b className={`sc-num tnum${Math.max(fmt(hit.base).length, fmt(hit.eff).length) > 3 ? " long" : ""}`}>{fmt(counting ? v : hit.base)}</b>
          <span className="sc-meter">
            <i style={{ width: `${Math.min(100, hit.base)}%` }} />
          </span>
        </div>
      </div>
    </div>
  );
}

export function Table({
  kind,
  a,
  b,
  plays,
  typeAdvantage,
  intro,
  outcome,
}: {
  kind: "sim" | "duel";
  a: CardModel;
  b: CardModel;
  plays: Play[];
  typeAdvantage: Side | null;
  intro: string;
  outcome: Outcome;
}) {
  const N = plays.length;
  const sim = kind === "sim";
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [final, setFinal] = useState(false);
  const [auto, setAuto] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const field = useRef<FieldHandle>(null);
  const clashRef = useRef<HTMLDivElement>(null);
  const seatA = useRef<HTMLDivElement>(null);
  const seatB = useRef<HTMLDivElement>(null);
  const reduced = useReduced();

  const resolved = step === 0 ? 0 : past(phase, "impact") ? step : step - 1;
  const done = plays.slice(0, resolved);
  const score = { a: done.filter((r) => r.winner === "a").length, b: done.filter((r) => r.winner === "b").length };
  const cur = view ?? (step > 0 ? step - 1 : null);
  const ph: Phase = view !== null ? "rest" : phase;
  const finished = step >= N;
  const end = final && view === null;
  const winnerCard = outcome.winner === "a" ? a : outcome.winner === "b" ? b : null;

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const at = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));

  function finish() {
    setFinal(true);
    setAuto(false);
    sound.play("stamp");
    if (outcome.winner === "empate") field.current?.pulseFrom(clashRef.current, 0.7);
    else field.current?.pulseFrom((outcome.winner === "a" ? seatA : seatB).current, 1.3, { gold: true });
  }

  function strike(r: Play) {
    const band = bandOf(Math.abs(r.a.eff - r.b.eff));
    const power = r.winner === "empate" ? 0.32 : band === "apertada" ? 0.5 : band === "clara" ? 0.8 : 1.1;
    field.current?.pulseFrom(clashRef.current, power, { push: r.winner === "a" ? 1 : r.winner === "b" ? -1 : 0 });
    sound.play(r.winner === "empate" ? "tie" : "clash");
  }

  function go(n: number, skip = false) {
    clear();
    setStep(n);
    setView(null);
    setFinal(false);
    if (n === 0) return setPhase("idle");
    if (skip || prefersReduced()) {
      setPhase("rest");
      if (!skip) sound.play("reveal");
      if (n === N) {
        if (skip) finish();
        else at(1200, finish);
      }
      return;
    }
    const r = plays[n - 1];
    const t = timeline(r);
    setPhase("deal");
    sound.play("deal");
    at(t.flip, () => {
      setPhase("flip");
      sound.play("reveal");
    });
    at(t.count, () => setPhase("count"));
    at(t.lunge, () => setPhase("lunge"));
    at(t.impact, () => {
      setPhase("impact");
      strike(r);
    });
    at(t.rest, () => setPhase("rest"));
    if (n === N) at(t.rest + 1400, finish);
  }

  useEffect(() => {
    if (!auto || phase !== "rest" || step >= N) return;
    const t = setTimeout(() => go(step + 1), prefersReduced() ? 2400 : 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go só agenda o próximo passo
  }, [auto, phase, step]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function watch() {
    setAuto(true);
    if (finished) go(1);
    else if (phase === "idle" || phase === "rest") go(step + 1);
  }

  function inspect(i: number) {
    setAuto(false);
    setView(i === step - 1 ? null : i);
  }

  let text: string;
  let spoken: string;
  if (view !== null) {
    text = plays[view].line;
    spoken = `Rodada ${view + 1}, ${label(plays[view], sim)}: @${a.login} ${fmt(plays[view].a.eff)}, @${b.login} ${fmt(plays[view].b.eff)}. ${text}`;
  } else if (final) {
    text = outcome.verdict;
    spoken = `${outcome.verdict}. Placar: ${outcome.score.a} a ${outcome.score.b}.`;
  } else if (resolved === 0) {
    text = spoken = intro;
  } else {
    const r = plays[resolved - 1];
    text = r.line;
    spoken = `Rodada ${resolved}, ${label(r, sim)}: @${a.login} ${fmt(r.a.eff)}, @${b.login} ${fmt(r.b.eff)}. ${text}`;
  }
  const typed = useTyped(text);

  const seat = (k: Side, card: CardModel) => {
    const win = final && outcome.winner === k;
    const lose = final && outcome.winner !== "empate" && outcome.winner !== k;
    return (
      <div ref={k === "a" ? seatA : seatB} className={`seat seat-${k}${win ? " win" : ""}${lose ? " lose" : ""}`} data-type={card.type}>
        <div className="seat-card">
          {typeAdvantage === k && <span className="tag adv">tipo ×1,15</span>}
          <MiniCard card={card} extra={win && !reduced ? <span className="sweep" aria-hidden="true" /> : null} />
        </div>
        <ol className="row" aria-label={`Cartas de @${card.login}`}>
          {plays.map((r, i) => {
            const hit = r[k];
            const open = i < resolved;
            const away = !open && i === step - 1;
            const name = STAT_INFO[hit.stat].label;
            return (
              <li key={i} className={`pc${open ? ` open ${result(r, k)}` : ""}${away ? " away" : ""}${open && !end && i === cur ? " now" : ""}`}>
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => inspect(i)}
                  aria-label={open ? `Rodada ${i + 1}: ${name}, ${fmt(hit.eff)}` : `Rodada ${i + 1}, carta virada`}
                >
                  <span className="pc-in" aria-hidden="true">
                    <span className="pc-back" />
                    <span className="pc-front">
                      <small>{SHORT[hit.stat]}</small>
                      <b className="tnum">{fmt(hit.eff)}</b>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    );
  };

  const shownRound = cur !== null && !end ? plays[cur] : null;
  const board = (
    <div className={`board${end ? " board-end" : ""}`}>
      <p className={`board-top${final && winnerCard ? " gold" : ""}`}>
        {final ? (winnerCard ? `@${winnerCard.login} vence` : "Empate") : cur !== null ? `rodada ${cur + 1} de ${N}` : `${NUM[6 - N]} rodadas`}
      </p>
      <p className="score tnum">
        <span>{final ? outcome.score.a : score.a}</span> a <span>{final ? outcome.score.b : score.b}</span>
      </p>
      <p className="board-sub">
        {end ? outcome.how : shownRound && cur !== null ? (final ? `rodada ${cur + 1}, ${label(shownRound, sim)}` : label(shownRound, sim)) : sim ? "uma por stat" : "mãos viradas para baixo"}
      </p>
    </div>
  );

  return (
    <section className={`mesa kind-${kind}${final ? " is-final" : ""}${step === 0 ? " is-idle" : ""}`} aria-label="Mesa">
      <div className="mesa-set">
        <GlyphField ref={field} seed={`${a.login}:${b.login}`} />
        {seat("a", a)}
        <div className="mesa-center">
          <div className="board-slot">{!end && board}</div>
          <div className={`clash${end ? " is-end" : ""}`} ref={clashRef} aria-hidden={end ? undefined : "true"}>
            {end
              ? board
              : shownRound &&
                cur !== null && (
                  <div className={`clash-in ph-${ph}`} key={`${cur}-${view !== null}`}>
                    <PlayCard k="a" hit={shownRound.a} ph={ph} res={result(shownRound, "a")} />
                    <PlayCard k="b" hit={shownRound.b} ph={ph} res={result(shownRound, "b")} />
                  </div>
                )}
          </div>
          <div className={`calc${shownRound && past(ph, "count") ? "" : " is-hidden"}`} aria-hidden="true">
            {shownRound &&
              (["a", "b"] as const).map((k) => (
                <p key={k} className={`calc-${k}`}>
                  {shownRound[k].mods.length > 0 && (
                    <>
                      <span className="tnum">{shownRound[k].base}</span>
                      {shownRound[k].mods.map((m, i) => (
                        <span key={m} className="tag" style={{ animationDelay: `${i * 140}ms` }}>
                          {m}
                        </span>
                      ))}
                      <span className="tnum">= {fmt(shownRound[k].eff)}</span>
                    </>
                  )}
                </p>
              ))}
          </div>
        </div>
        {seat("b", b)}
      </div>
      <div className="narration" onClick={typed.finish}>
        <p aria-hidden="true">
          {typed.shown}
          {!typed.done && <span className="caret" />}
        </p>
        <p className="sr-only" aria-live="polite">
          {spoken}
        </p>
      </div>
      <div className="controls">
        <button className="btn" type="button" data-sfx={auto ? undefined : true} onClick={auto ? () => setAuto(false) : watch}>
          <Icon name={auto ? "pause" : "play"} />
          <span>{auto ? "Pausar" : finished ? "Assistir de novo" : step === 0 ? "Assistir" : "Continuar"}</span>
        </button>
        <button className="btn btn-quiet" type="button" data-sfx onClick={() => go(step + 1)} disabled={auto || finished}>
          Próxima rodada
        </button>
        <button
          className="btn btn-quiet"
          type="button"
          data-sfx
          onClick={() => {
            setAuto(false);
            go(N, true);
          }}
          disabled={finished}
        >
          <Icon name="skip" />
          Ver o resultado
        </button>
      </div>
    </section>
  );
}

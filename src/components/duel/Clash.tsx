"use client";

import { useEffect, useState } from "react";
import type { DuelRound } from "@/lib/rules/duel";
import { COUNTER_BONUS, MOMENTUM_BONUS, TYPE_BONUS } from "@/lib/rules/duel";
import { STAT_INFO } from "@/lib/card/view";

export type Phase = "idle" | "reveal" | "clash" | "impact" | "rest";

const one = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 1 });
const mult = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCount(from: number, to: number, run: boolean, ms = 650) {
  const [v, setV] = useState(from);
  useEffect(() => {
    if (!run || reduced()) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, run, ms]);
  return run && !reduced() ? v : to;
}

function Side({ r, k, typeAdv, phase }: { r: DuelRound; k: "a" | "b"; typeAdv: boolean; phase: Phase }) {
  const base = k === "a" ? r.aBase : r.bBase;
  const eff = k === "a" ? r.aEff : r.bEff;
  const stat = k === "a" ? r.a : r.b;
  const counting = phase === "clash" || phase === "impact" || phase === "rest";
  const v = useCount(base, eff, counting);
  const mods = [
    typeAdv && `tipo ×${mult(TYPE_BONUS)}`,
    r.counter === k && `contra-ataque ×${mult(COUNTER_BONUS)}`,
    r.momentum === k && `embalo ×${mult(MOMENTUM_BONUS)}`,
  ].filter(Boolean) as string[];
  const res = phase !== "impact" && phase !== "rest" ? "" : r.winner === "empate" ? "draw" : r.winner === k ? "won" : "lost";
  return (
    <div className={`cl-side cl-${k} ${res}`}>
      <span className="cl-stat">{STAT_INFO[stat].label}</span>
      <b className="cl-num tnum">{one(counting ? v : base)}</b>
      <span className="cl-mods">
        {mods.map((m, i) => (
          <span key={m} className="cl-mod" style={{ animationDelay: `${120 + i * 160}ms` }}>
            {m}
          </span>
        ))}
      </span>
    </div>
  );
}

const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const ang = (i / 16) * Math.PI * 2 + (i % 3) * 0.2;
  const dist = 70 + ((i * 37) % 60);
  return { dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist * 0.7, rot: (i * 47) % 360, size: 6 + (i % 3) * 3, delay: (i % 4) * 25 };
});

export function Sparks({ color, side }: { color: string; side?: "a" | "b" }) {
  const push = side === "a" ? 1 : side === "b" ? -1 : 0;
  return (
    <span className="sparks" aria-hidden="true" style={{ ["--t" as string]: color }}>
      {SPARKS.map((s, i) => (
        <i
          key={i}
          style={{
            ["--dx" as string]: `${s.dx + push * 40}px`,
            ["--dy" as string]: `${s.dy}px`,
            ["--r" as string]: `${s.rot}deg`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}ms`,
          }}
        />
      ))}
    </span>
  );
}

export function Clash({ round, phase, typeAdvantage, winnerColor }: { round: DuelRound; phase: Phase; typeAdvantage: "a" | "b" | null; winnerColor: string }) {
  if (phase === "idle") return null;
  return (
    <div className={`clash ph-${phase}`} aria-hidden="true">
      <Side r={round} k="a" typeAdv={typeAdvantage === "a"} phase={phase} />
      <span className="cl-vs">{phase === "impact" ? (round.winner === "empate" ? "=" : round.winner === "a" ? "›" : "‹") : "vs"}</span>
      <Side r={round} k="b" typeAdv={typeAdvantage === "b"} phase={phase} />
      {phase === "impact" && round.winner !== "empate" && <Sparks color={winnerColor} side={round.winner} />}
      {phase === "impact" && <span className="cl-ring" />}
    </div>
  );
}

export function useTyped(text: string, cps = 110) {
  const [state, setState] = useState({ text, n: text.length });
  if (state.text !== text) setState({ text, n: reduced() ? text.length : 0 });
  useEffect(() => {
    if (state.n >= text.length) return;
    const t = setTimeout(() => setState((s) => ({ ...s, n: Math.min(s.text.length, s.n + 3) })), 3000 / cps);
    return () => clearTimeout(t);
  }, [state, text, cps]);
  return { shown: text.slice(0, state.n), done: state.n >= text.length, finish: () => setState({ text, n: text.length }) };
}

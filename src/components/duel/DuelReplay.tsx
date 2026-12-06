"use client";

import { useEffect, useState } from "react";
import type { CardModel } from "@/lib/types";
import type { DuelResult, DuelRound, Hand } from "@/lib/rules/duel";
import { COUNTER_BONUS, MOMENTUM_BONUS, TYPE_BONUS } from "@/lib/rules/duel";
import { ADVANTAGE_LINE } from "@/lib/rules/element";
import { STAT_INFO } from "@/lib/card/view";
import { MiniCard } from "@/components/card/MiniCard";
import { Icon } from "@/components/ui/Sprite";

const one = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const mult = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const ORD = ["Primeira", "Segunda", "Terceira"];
const SHORT: Record<string, string> = { poder: "pod", constancia: "const", velocidade: "vel", sinergia: "sin", versatilidade: "vers", carisma: "car" };

interface Side {
  card: CardModel;
  hand: Hand;
}

function math(r: DuelRound, k: "a" | "b", typeAdv: boolean) {
  const parts = [`${r[k === "a" ? "aBase" : "bBase"]}`];
  if (typeAdv) parts.push(`tipo ×${mult(TYPE_BONUS)}`);
  if (r.counter === k) parts.push(`contra-ataque ×${mult(COUNTER_BONUS)}`);
  if (r.momentum === k) parts.push(`embalo ×${mult(MOMENTUM_BONUS)}`);
  return parts;
}

export function DuelReplay({ a, b, result, startAt = 0 }: { a: Side; b: Side; result: DuelResult; startAt?: number }) {
  const [step, setStep] = useState(startAt);
  const [hit, setHit] = useState<"a" | "b" | null>(null);
  const [auto, setAuto] = useState(false);
  const finished = step >= 3;
  const done = result.rounds.slice(0, step);
  const won = { a: done.filter((r) => r.winner === "a").length, b: done.filter((r) => r.winner === "b").length };
  const cur = step > 0 && step <= 3 ? result.rounds[step - 1] : null;

  const adv = result.typeAdvantage;
  const advSide = adv === "a" ? a : adv === "b" ? b : null;
  const other = adv === "a" ? b : a;
  const advTxt = advSide
    ? `Vantagem de tipo para @${advSide.card.login}: ${advSide.card.type} vence ${other.card.type}, ${ADVANTAGE_LINE[advSide.card.type as keyof typeof ADVANTAGE_LINE]}.`
    : "Nenhum dos dois tem vantagem de tipo.";

  let dialog: string;
  if (step === 0) dialog = `@${a.card.login} desafiou @${b.card.login}. As mãos estão viradas para baixo. ${advTxt}`;
  else if (cur) {
    const label = `${STAT_INFO[cur.a].label} contra ${STAT_INFO[cur.b].label}`;
    dialog =
      cur.winner === "empate"
        ? `${ORD[step - 1]} rodada, ${label}. ${cur.narration}.`
        : `${ORD[step - 1]} rodada, ${label}. ${cur.narration}! ${one(cur.winner === "a" ? cur.aEff : cur.bEff)} contra ${one(cur.winner === "a" ? cur.bEff : cur.aEff)}.`;
    if (step === 3) dialog += ` ${result.verdict}`;
  } else dialog = result.verdict;

  useEffect(() => {
    if (!auto || step >= 3) return;
    const t = setTimeout(() => go(step + 1), step === 0 ? 600 : 2200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go só muda o passo
  }, [auto, step]);

  function watch() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return go(3);
    if (finished) setStep(0);
    setAuto(true);
  }

  function go(n: number) {
    setStep(n);
    if (n >= 3) setAuto(false);
    const r = n > 0 && n <= 3 ? result.rounds[n - 1] : null;
    if (r && r.winner !== "empate" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHit(r.winner === "a" ? "b" : "a");
      setTimeout(() => setHit(null), 420);
    }
  }

  const side = (k: "a" | "b", s: Side) => {
    const win = finished && result.winner === k;
    const lose = finished && result.winner !== "empate" && result.winner !== k;
    return (
      <div className={["fighter", hit === k ? "hit" : "", win ? "win" : "", lose ? "lose" : ""].filter(Boolean).join(" ")} data-type={s.card.type}>
        {win && (
          <span className="tag win-tag">
            vencedora, {result.decidedBy === "rodadas" ? `${Math.max(result.score.a, result.score.b)} a ${Math.min(result.score.a, result.score.b)}` : result.decidedBy === "xp" ? "no XP" : "na soma"}
          </span>
        )}
        <MiniCard card={s.card} extra={win ? <span className="sweep" aria-hidden="true" /> : null} />
        <ol className="played" aria-label={`Mão de @${s.card.login}`}>
          {s.hand.map((st, i) => {
            const open = i < step;
            const r = result.rounds[i];
            const res = !open ? "" : r.winner === "empate" ? "draw" : r.winner === k ? "won" : "lost";
            return (
              <li key={i} className={`pc ${open ? "open" : ""} ${res} ${i === step - 1 ? "now" : ""}`}>
                <span className="pc-in">
                  <span className="pc-back" aria-hidden="true" />
                  <span className="pc-front">
                    <small>rodada {i + 1}</small>
                    <strong>
                      <span className="pc-long">{STAT_INFO[st].label}</span>
                      <span className="pc-short" aria-hidden="true">{SHORT[st]}</span>
                    </strong>
                    <b className="tnum">{open ? one(k === "a" ? r.aEff : r.bEff) : ""}</b>
                  </span>
                </span>
                <span className="sr-only">{open ? `${STAT_INFO[st].label}, ${one(k === "a" ? r.aEff : r.bEff)}` : "carta virada"}</span>
              </li>
            );
          })}
        </ol>
      </div>
    );
  };

  return (
    <div className="battle-grid duel-grid">
      <div className="arena-wrap">
        <div className="arena">
          {side("a", a)}
          {side("b", b)}
        </div>
        <div className="dialog">
          <p aria-live="polite">{dialog}</p>
        </div>
        <div className="arena-ctrl">
          {auto ? (
            <button className="btn" type="button" onClick={() => setAuto(false)}>
              <Icon name="skip" />
              <span>Pausar</span>
            </button>
          ) : (
            <button className="btn" type="button" onClick={watch}>
              <Icon name="play" />
              <span>{finished ? "Assistir de novo" : step === 0 ? "Assistir o duelo" : "Continuar"}</span>
            </button>
          )}
          <button className="btn btn-quiet" type="button" onClick={() => go(step + 1)} disabled={finished || auto}>
            <span>Próxima rodada</span>
          </button>
          <button className="btn btn-quiet" type="button" onClick={() => { setAuto(false); go(3); }} disabled={finished}>
            <Icon name="skip" />
            <span>Ver o resultado</span>
          </button>
        </div>
      </div>
      <div className="scoreboard">
        <p className="score tnum">
          {won.a} a {won.b}
        </p>
        <p className="verdict">
          {finished
            ? result.decidedBy === "soma"
              ? "Rodadas empatadas no placar. Decidiu a soma dos valores efetivos"
              : result.decidedBy === "xp"
                ? "Rodadas e soma empatadas. Decidiu o XP acumulado"
                : result.decidedBy === "empate"
                ? "Empate nas rodadas, na soma e no XP"
                : `Rodadas vencidas por @${a.card.login} e @${b.card.login}`
            : `Rodadas vencidas por @${a.card.login} e @${b.card.login}${step ? " até agora" : ""}`}
        </p>
        <table className="rounds">
          <thead>
            <tr>
              <th scope="col">Rodada</th>
              <th scope="col" className="num">{a.card.login}</th>
              <th scope="col" className="num">{b.card.login}</th>
            </tr>
          </thead>
          <tbody>
            {result.rounds.map((r, i) => (
              <tr key={i} className={i === step - 1 ? "now" : undefined}>
                <td>{i + 1}</td>
                {(["a", "b"] as const).map((k) =>
                  i >= step ? (
                    <td key={k} className="num l">–</td>
                  ) : (
                    <td key={k} className={`num ${r.winner === k ? "w" : "l"}`}>
                      <span className="rs">{STAT_INFO[k === "a" ? r.a : r.b].label}</span>
                      {one(k === "a" ? r.aEff : r.bEff)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {cur && (
          <div className="calc" aria-label="Como a rodada foi calculada">
            {(["a", "b"] as const).map((k) => (
              <p key={k}>
                <span className="calc-who">@{(k === "a" ? a : b).card.login}</span>
                <span className="calc-math">
                  {math(cur, k, adv === k).join(" ")} = <b>{one(k === "a" ? cur.aEff : cur.bEff)}</b>
                </span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

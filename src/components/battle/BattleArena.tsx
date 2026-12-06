"use client";

import { useState, useSyncExternalStore } from "react";
import type { BattleResult, CardModel } from "@/lib/types";
import { ADVANTAGE_LINE } from "@/lib/rules/element";
import { STAT_INFO } from "@/lib/card/view";
import { MiniCard } from "@/components/card/MiniCard";
import { Icon } from "@/components/ui/Sprite";

const ORD = ["Primeira", "Segunda", "Terceira", "Quarta", "Quinta", "Sexta"];
const one = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function Pv({ lost }: { lost: number }) {
  return (
    <div className="pv">
      <p className="pv-label">
        <span>PV</span>
        <span>{6 - lost}/6</span>
      </p>
      <div className="pv-bar" aria-hidden="true">
        {Array.from({ length: 6 }, (_, k) => <i key={k} className={k >= 6 - lost ? "lost" : undefined} />)}
      </div>
    </div>
  );
}

export function BattleArena({ result, a, b }: { result: BattleResult; a: CardModel; b: CardModel }) {
  const [step, setStep] = useState(0);
  const [hit, setHit] = useState<"a" | "b" | null>(null);
  const reduced = useSyncExternalStore(
    (cb) => {
      const m = matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  const done = result.rounds.slice(0, step);
  const lostA = done.filter((r) => r.winner === "b").length;
  const lostB = done.filter((r) => r.winner === "a").length;
  const finished = step >= 6;
  const mirror = a.login === b.login;

  const adv = result.typeAdvantage;
  const advCard = adv === "a" ? a : adv === "b" ? b : null;
  const other = adv === "a" ? b : a;
  const advTxt =
    advCard && advCard.type !== "neutro" && other.type !== "neutro"
      ? `Vantagem de tipo para @${advCard.login}: ${advCard.type} vence ${other.type}, ${ADVANTAGE_LINE[advCard.type]}.`
      : "Nenhum dos dois tem vantagem de tipo.";

  let dialog: string;
  if (step === 0) dialog = mirror ? `@${a.login} encara o próprio reflexo! ${advTxt}` : `@${a.login} desafiou @${b.login}! ${advTxt}`;
  else if (finished) dialog = result.verdict;
  else {
    const r = result.rounds[step - 1];
    const label = STAT_INFO[r.stat].label;
    dialog =
      r.winner === "empate"
        ? `${ORD[step - 1]} rodada, ${label}. ${r.narration}.`
        : `${ORD[step - 1]} rodada, ${label}. ${r.narration}! ${one(r.winner === "a" ? r.aEff : r.bEff)} contra ${one(r.winner === "a" ? r.bEff : r.aEff)}.`;
  }

  function go(n: number) {
    setStep(n);
    const r = n > 0 && n <= 6 ? result.rounds[n - 1] : null;
    if (r && r.winner !== "empate" && !reduced && n !== 6) {
      setHit(r.winner === "a" ? "b" : "a");
      setTimeout(() => setHit(null), 420);
    }
  }

  const winScore = result.winner === "a" ? `${result.score.a} a ${result.score.b}` : `${result.score.b} a ${result.score.a}`;
  const fighter = (k: "a" | "b", card: CardModel, lost: number) => {
    const cls = ["fighter", hit === k ? "hit" : "", finished && result.winner === k ? "win" : "", finished && result.winner !== "empate" && result.winner !== k ? "lose" : ""]
      .filter(Boolean)
      .join(" ");
    return (
      <div className={cls} data-type={card.type}>
        {finished && result.winner === k && (
          <span className="tag win-tag">vencedora, {result.decidedBy === "rodadas" ? winScore : "no desempate"}</span>
        )}
        <MiniCard card={card} extra={finished && result.winner === k && !reduced ? <span className="sweep" aria-hidden="true" /> : null} />
        <div className="pv-slot">
          <Pv lost={lost} />
        </div>
      </div>
    );
  };

  return (
    <div className="battle-grid">
      <div className="arena-wrap">
        <div className="arena">
          {fighter("a", a, lostA)}
          {fighter("b", b, lostB)}
        </div>
        <div className="dialog">
          <p aria-live="polite">{dialog}</p>
        </div>
        <div className="arena-ctrl">
          <button className="btn" type="button" onClick={() => go(finished ? 0 : step + 1)}>
            <Icon name="play" />
            <span>{finished ? "Recomeçar a batalha" : step === 0 ? "Começar a batalha" : "Próxima rodada"}</span>
          </button>
          <button className="btn btn-quiet" type="button" onClick={() => go(6)} disabled={finished}>
            <Icon name="skip" />
            <span>Ver o resultado</span>
          </button>
        </div>
      </div>
      <div className="scoreboard">
        <p className="score tnum">
          {lostB} a {lostA}
        </p>
        <p className="verdict">
          {finished
            ? `Rodadas vencidas por @${a.login} e @${b.login}, decidido ${{ rodadas: "nas rodadas", soma: "pela soma dos stats", xp: "pelo XP", "empate-tecnico": "em empate técnico" }[result.decidedBy]}.`
            : `Rodadas vencidas por @${a.login} e @${b.login}${step ? " até agora" : ""}. Quem tem vantagem de tipo multiplica os stats por 1,15.`}
        </p>
        <table className="rounds">
          <thead>
            <tr>
              <th scope="col">Rodada</th>
              <th scope="col" className="num">{a.login}</th>
              <th scope="col" className="num">{b.login}</th>
            </tr>
          </thead>
          <tbody>
            {result.rounds.map((r, i) => (
              <tr key={r.stat} className={i === step - 1 ? "now" : undefined}>
                <td>{STAT_INFO[r.stat].label}</td>
                {(["a", "b"] as const).map((k) =>
                  i >= step ? (
                    <td key={k} className="num l">–</td>
                  ) : (
                    <td key={k} className={`num ${r.winner === k ? "w" : "l"}`}>
                      {one(k === "a" ? r.aEff : r.bEff)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

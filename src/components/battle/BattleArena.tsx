import type { BattleResult, CardModel } from "@/lib/types";
import { ADVANTAGE_LINE } from "@/lib/rules/element";
import { Table, type Play } from "./Table";

const HOW: Record<BattleResult["decidedBy"], string> = {
  rodadas: "nas rodadas",
  soma: "no desempate pela soma",
  xp: "no desempate por XP",
  "empate-tecnico": "empate técnico",
};

export function advantageText(adv: "a" | "b" | null, a: Pick<CardModel, "login" | "type">, b: Pick<CardModel, "login" | "type">) {
  const [w, l] = adv === "a" ? [a, b] : adv === "b" ? [b, a] : [null, null];
  if (!w || !l || w.type === "neutro" || l.type === "neutro") return "Nenhum dos dois tem vantagem de tipo.";
  return `Vantagem de tipo para @${w.login}: ${w.type} vence ${l.type}, ${ADVANTAGE_LINE[w.type]}.`;
}

export function BattleArena({ result, a, b }: { result: BattleResult; a: CardModel; b: CardModel }) {
  const adv = result.typeAdvantage;
  const plays: Play[] = result.rounds.map((r) => ({
    a: { stat: r.stat, base: r.a, eff: r.aEff, mods: adv === "a" ? ["tipo ×1,15"] : [] },
    b: { stat: r.stat, base: r.b, eff: r.bEff, mods: adv === "b" ? ["tipo ×1,15"] : [] },
    winner: r.winner,
    line: r.winner === "empate" ? `${r.narration}.` : `${r.narration}!`,
  }));
  const intro = a.login === b.login ? `@${a.login} encara o próprio reflexo! ${advantageText(adv, a, b)}` : `@${a.login} desafiou @${b.login}! ${advantageText(adv, a, b)}`;
  return (
    <Table
      kind="sim"
      a={a}
      b={b}
      plays={plays}
      typeAdvantage={adv}
      intro={intro}
      outcome={{ winner: result.winner, score: result.score, how: HOW[result.decidedBy], verdict: result.verdict }}
    />
  );
}

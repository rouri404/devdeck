import type { CardModel } from "@/lib/types";
import type { DuelResult, DuelRound, Hand } from "@/lib/rules/duel";
import { COUNTER_BONUS, MOMENTUM_BONUS, TYPE_BONUS } from "@/lib/rules/duel";
import { advantageText } from "@/components/battle/BattleArena";
import { Table, type Play } from "@/components/battle/Table";

const mult = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

const HOW: Record<DuelResult["decidedBy"], string> = {
  rodadas: "nas rodadas",
  soma: "no desempate pela soma",
  xp: "no desempate por XP",
  empate: "empate técnico",
};

interface Side {
  card: CardModel;
  hand: Hand;
}

function mods(r: DuelRound, k: "a" | "b", typeAdv: boolean) {
  const out: string[] = [];
  if (typeAdv) out.push(`tipo ×${mult(TYPE_BONUS)}`);
  if (r.counter === k) out.push(`contra-ataque ×${mult(COUNTER_BONUS)}`);
  if (r.momentum === k) out.push(`embalo ×${mult(MOMENTUM_BONUS)}`);
  return out;
}

export function DuelReplay({ a, b, result }: { a: Side; b: Side; result: DuelResult }) {
  const adv = result.typeAdvantage;
  const plays: Play[] = result.rounds.map((r) => ({
    a: { stat: r.a, base: r.aBase, eff: r.aEff, mods: mods(r, "a", adv === "a") },
    b: { stat: r.b, base: r.bBase, eff: r.bEff, mods: mods(r, "b", adv === "b") },
    winner: r.winner,
    line: r.winner === "empate" ? `${r.narration}.` : `${r.narration}!`,
  }));
  return (
    <Table
      kind="duel"
      a={a.card}
      b={b.card}
      plays={plays}
      typeAdvantage={adv}
      intro={`@${a.card.login} desafiou @${b.card.login}. As mãos estão viradas para baixo. ${advantageText(adv, a.card, b.card)}`}
      outcome={{ winner: result.winner, score: result.score, how: HOW[result.decidedBy], verdict: result.verdict }}
    />
  );
}

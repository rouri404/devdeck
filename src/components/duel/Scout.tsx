"use client";

import { STAT_ORDER, type CardModel, type ElementType, type StatKey } from "@/lib/types";
import { TYPE_BONUS } from "@/lib/rules/duel";
import { beats } from "@/lib/rules/element";
import { STAT_INFO } from "@/lib/card/view";
import { MiniCard } from "@/components/card/MiniCard";

export function topStats(c: Pick<CardModel, "stats">, n = 3): StatKey[] {
  const sorted = [...STAT_ORDER].sort((a, b) => c.stats[b] - c.stats[a] || STAT_ORDER.indexOf(a) - STAT_ORDER.indexOf(b));
  const cut = c.stats[sorted[n - 1]];
  return sorted.filter((s) => c.stats[s] >= cut);
}

function matchup(mine: ElementType, theirs: ElementType, login: string) {
  const bonus = TYPE_BONUS.toLocaleString("pt-BR");
  if (beats(mine, theirs)) return { cls: "good", text: `Seu tipo ${mine} vence ${theirs}: ×${bonus} para você` };
  if (beats(theirs, mine)) return { cls: "bad", text: `O tipo ${theirs} vence ${mine}: ×${bonus} para @${login}` };
  return { cls: "even", text: "Sem vantagem de tipo" };
}

export function Scout({ rival, mine, children }: { rival: CardModel; mine: Pick<CardModel, "type">; children?: React.ReactNode }) {
  const top = topStats(rival);
  const m = matchup(mine.type, rival.type, rival.login);
  return (
    <div className="scout" data-type={rival.type}>
      <MiniCard card={rival} />
      {children}
      <p className={`scout-match ${m.cls}`}>{m.text}</p>
      <ul className="scout-stats" aria-label={`Stats mais altos de @${rival.login}`}>
        {top.map((s) => (
          <li key={s} className="top">
            <span>{STAT_INFO[s].label}</span>
            <b className="tnum">{rival.stats[s]}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

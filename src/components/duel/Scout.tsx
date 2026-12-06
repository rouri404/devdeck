"use client";

import { STAT_ORDER, type CardModel, type ElementType, type StatKey } from "@/lib/types";
import { COUNTERS, TYPE_BONUS } from "@/lib/rules/duel";
import { beats } from "@/lib/rules/element";
import { STAT_INFO } from "@/lib/card/view";

export type ScoutCard = Pick<CardModel, "login" | "name" | "avatarUrl" | "type" | "stats" | "ovr">;

export function topStats(c: Pick<CardModel, "stats">, n = 3): StatKey[] {
  const sorted = [...STAT_ORDER].sort((a, b) => c.stats[b] - c.stats[a] || STAT_ORDER.indexOf(a) - STAT_ORDER.indexOf(b));
  const cut = c.stats[sorted[n - 1]];
  return sorted.filter((s) => c.stats[s] >= cut);
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

export const counterOf = (s: StatKey): StatKey => STAT_ORDER.find((x) => COUNTERS[x] === s)!;

function matchup(mine: ElementType, theirs: ElementType, login: string) {
  const bonus = TYPE_BONUS.toLocaleString("pt-BR");
  if (beats(mine, theirs)) return { cls: "good", text: `Seu tipo ${mine} vence ${theirs}: você joga com ×${bonus} em todas as rodadas` };
  if (beats(theirs, mine)) return { cls: "bad", text: `O tipo ${theirs} de @${login} vence ${mine}: @${login} joga com ×${bonus}` };
  return { cls: "even", text: "Sem vantagem de tipo para nenhum lado" };
}

export function Scout({ rival, mine }: { rival: ScoutCard; mine: Pick<CardModel, "type"> }) {
  const top = topStats(rival);
  const m = matchup(mine.type, rival.type, rival.login);
  return (
    <div className="scout" data-type={rival.type}>
      <div className="scout-head">
        {rival.avatarUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno
          <img src={`${rival.avatarUrl}${rival.avatarUrl.includes("?") ? "&" : "?"}s=80`} alt="" width={40} height={40} />
        )}
        <p>
          <strong>@{rival.login}</strong>
          <span>
            <i className="type-dot" aria-hidden="true" />
            {rival.type}, ovr {rival.ovr}
          </span>
        </p>
      </div>
      <p className={`scout-match ${m.cls}`}>{m.text}</p>
      <ul className="scout-stats" aria-label={`Stats de @${rival.login}`}>
        {STAT_ORDER.map((s) => (
          <li key={s} className={top.includes(s) ? "top" : undefined}>
            <span>{STAT_INFO[s].label}</span>
            <span className="sb" aria-hidden="true">
              <i style={{ width: `${rival.stats[s]}%` }} />
            </span>
            <b className="tnum">{rival.stats[s]}</b>
          </li>
        ))}
      </ul>
      <p className="scout-tip">
        Os stats mais altos de @{rival.login} são {list(top.map((s) => STAT_INFO[s].label))}. Quem contra-ataca cada um:{" "}
        {list(top.map((s) => `${STAT_INFO[counterOf(s)].label} vence ${STAT_INFO[s].label}`))}
      </p>
    </div>
  );
}

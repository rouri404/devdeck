import type { CardModel } from "@/lib/types";
import { topMoves } from "@/lib/card/view";

const RAR = { comum: ["comum", 1], rara: ["rara", 2], lendaria: ["lendária", 3] } as const;
const n = (v: number) => v.toLocaleString("pt-BR");

export function MiniCard({ card, extra }: { card: CardModel; extra?: React.ReactNode }) {
  const tier = card.rarity.tier;
  const [move] = topMoves(card.stats, 1);
  return (
    <article
      className="mini"
      data-type={card.type}
      data-rarity={tier}
      data-stage={card.evolution.stage}
      aria-label={`Carta de @${card.login}, ${RAR[tier][0]}, tipo ${card.type}, OVR ${card.ovr}`}
    >
      <div className="panel">
        {tier === "lendaria" && <span className="holo" aria-hidden="true" />}
        <p className="c-stageline">
          <span>{card.evolution.stage}</span>
          <span className="rar">
            <span className="pips" aria-hidden="true">
              {Array.from({ length: RAR[tier][1] }, (_, i) => <i key={i} />)}
            </span>
            {RAR[tier][0]}
          </span>
        </p>
        <p className="c-title">
          <strong>@{card.login}</strong>
          <span className="c-ovr">
            <b>{card.ovr}</b>ovr
          </span>
        </p>
        <div className="c-art">
          {tier === "rara" && <span className="holo" aria-hidden="true" />}
          {card.avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno, sem otimização
            <img className="c-avatar" src={`${card.avatarUrl}${card.avatarUrl.includes("?") ? "&" : "?"}s=120`} alt="" width={60} height={60} />
          )}
        </div>
        <div className="c-moves">
          <div className="move">
            <span className="cost" aria-hidden="true">
              {Array.from({ length: move.cost }, (_, i) => <i key={i} />)}
            </span>
            <strong>{move.name}</strong>
            <b>{move.value}</b>
          </div>
        </div>
        <p className="c-dex">
          <span>{card.name ?? "Dev do GitHub"}</span>
        </p>
        <p className="c-foot">
          <span className="type-pip">{card.type}</span>
          <span className="tnum">{n(card.evolution.xp)} xp</span>
        </p>
      </div>
      {extra}
    </article>
  );
}

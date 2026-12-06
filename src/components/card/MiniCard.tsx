"use client";

import type { CardModel } from "@/lib/types";
import { cardFxLeave, cardFxMove } from "@/lib/card-fx";
import { topMoves } from "@/lib/card/view";
import { dioramaFor } from "@/lib/card/diorama";


const RAR = { comum: ["comum", 1], rara: ["rara", 2], lendaria: ["lendária", 3] } as const;
const n = (v: number) => v.toLocaleString("pt-BR");

export function MiniCard({ card, extra }: { card: CardModel; extra?: React.ReactNode }) {
  const tier = card.rarity.tier;
  const [move] = topMoves(card.stats, 1);
  return (
    <article
      className="mini"
      onPointerMove={(e) => cardFxMove(e.currentTarget, e.clientX, e.clientY, 0.7)}
      onPointerLeave={(e) => cardFxLeave(e.currentTarget)}
      data-type={card.type}
      data-rarity={tier}
      data-stage={card.evolution.stage}
      aria-label={`Carta de @${card.login}, ${RAR[tier][0]}, tipo ${card.type}, OVR ${card.ovr}`}
    >
      <div className="panel">
        <p className="c-stageline">
          <span className="c-stage">
            <b>{card.evolution.stage}</b>
          </span>
          <span className="rar">
            <span className="pips" aria-hidden="true">
              {Array.from({ length: RAR[tier][1] }, (_, i) => <i key={i} />)}
            </span>
            {RAR[tier][0]}
          </span>
        </p>
        <p className="c-title">
          {card.avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno, sem otimização
            <img className="c-face" src={`${card.avatarUrl}${card.avatarUrl.includes("?") ? "&" : "?"}s=48`} alt="" width={20} height={20} />
          )}
          <strong>@{card.login}</strong>
          <span className="c-ovr">
            <small>ovr</small>
            <b>{card.ovr}</b>
          </span>
        </p>
        <div className="c-art">
          <span className="fx-prism" aria-hidden="true" />
          <span className="c-diorama" dangerouslySetInnerHTML={{ __html: dioramaFor(card) }} />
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
      <span className="fx-holo" aria-hidden="true" />
      <span className="fx-glare" aria-hidden="true" />
      {extra}
    </article>
  );
}

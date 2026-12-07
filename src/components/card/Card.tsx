"use client";

import { useRef, useState, type PointerEvent } from "react";
import { STAT_ORDER, type CardModel, type ElementType, type GithubSnapshot } from "@/lib/types";
import { CYCLE } from "@/lib/rules/element";
import { calendarHoles, topMoves } from "@/lib/card/view";
import { LogoMark } from "@/components/layout/LogoMark";
import { Icon } from "@/components/ui/Sprite";
import { cardFxLeave, cardFxMove } from "@/lib/card-fx";
import { dioramaFor } from "@/lib/card/diorama";
import { radarSvg } from "@/lib/card/radar";

const RAR = { comum: ["comum", 1], rara: ["rara", 2], lendaria: ["lendária", 3] } as const;
const STAGES = ["bit", "byte", "kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

function neighbours(t: ElementType) {
  if (t === "neutro") return null;
  const i = CYCLE.indexOf(t);
  return { beats: CYCLE[(i + 1) % CYCLE.length], losesTo: CYCLE[(i + CYCLE.length - 1) % CYCLE.length] };
}

function RarityTag({ tier }: { tier: CardModel["rarity"]["tier"] }) {
  return (
    <span className="rar">
      <span className="pips" aria-hidden="true">
        {Array.from({ length: RAR[tier][1] }, (_, i) => <i key={i} />)}
      </span>
      {RAR[tier][0]}
    </span>
  );
}

const Fx = () => (
  <>
    <span className="fx-holo" aria-hidden="true" />
    <span className="fx-glare" aria-hidden="true" />
  </>
);

export function Card({
  card,
  calendar,
  dex,
  size = "full",
  label,
  initialFlipped = false,
  flipped: controlled,
  flipButton = true,
}: {
  card: CardModel;
  calendar: GithubSnapshot["lastYear"]["calendar"];
  dex: string;
  size?: "full" | "hero";
  label?: string;
  initialFlipped?: boolean;
  flipped?: boolean;
  flipButton?: boolean;
}) {
  const [own, setFlipped] = useState(initialFlipped);
  const flipped = controlled ?? own;
  const ref = useRef<HTMLDivElement>(null);
  const { stage } = card.evolution;
  const tier = card.rarity.tier;
  const prev = STAGES.indexOf(stage) > 0 ? `evolui de ${STAGES[STAGES.indexOf(stage) - 1]}` : "";
  const nb = neighbours(card.type);
  const holes = calendarHoles(calendar);
  const title = card.name ?? `@${card.login}`;
  const diorama = dioramaFor(card);
  const radar = radarSvg(STAT_ORDER.map((k) => card.stats[k]));

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (ref.current) cardFxMove(ref.current, e.clientX, e.clientY);
  }
  function onLeave() {
    if (ref.current) cardFxLeave(ref.current);
  }

  return (
    <div className={`u-card card-${size}`}>
      <div
        ref={ref}
        className={`card card-app${flipped ? " flipped" : ""}`}
        data-type={card.type}
        data-rarity={tier}
        data-stage={stage}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        role="img"
        aria-label={
          label ??
          `Carta de @${card.login}: ${RAR[tier][0]}, tipo ${card.type}, OVR ${card.ovr}, estágio ${stage}`
        }
      >
        <div className="card-inner">
          <div className="face face-front">
            <div className="panel">
              <p className="c-stageline">
                <span className="c-stage">
                  <b>{stage}</b>
                  {prev && <span className="c-prev">{prev}</span>}
                </span>
                <RarityTag tier={tier} />
              </p>
              <p className="c-title">
                {card.avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno, sem otimização
                  <img className="c-face" src={`${card.avatarUrl}${card.avatarUrl.includes("?") ? "&" : "?"}s=64`} alt="" width={28} height={28} />
                )}
                <strong>{title}</strong>
                <span className="c-ovr">
                  <small>ovr</small>
                  <b>{card.ovr}</b>
                </span>
              </p>
              <div className="c-art">
                <span className="fx-prism" aria-hidden="true" />
                <span className="c-diorama" dangerouslySetInnerHTML={{ __html: diorama }} />
              </div>
              <p className="c-dex">
                <span>{card.flags.emptyProfile ? "Toda lenda começa com um git init" : dex}</span>
                <span className="sn">nº {card.serial.slice(1)}</span>
              </p>
              <div className="c-moves">
                {topMoves(card.stats, 2).map((m) => (
                  <div className="move" key={m.stat}>
                    <span className="cost" aria-hidden="true">
                      {Array.from({ length: m.cost }, (_, i) => <i key={i} />)}
                    </span>
                    <strong>{m.name}</strong>
                    <b>{m.value}</b>
                  </div>
                ))}
              </div>
              <p className="c-foot">
                <span className="type-pip">{card.type}</span>
                {nb ? (
                  <>
                    <span className="c-beats">vence {nb.beats}</span>
                    <span className="c-loses">perde para {nb.losesTo}</span>
                  </>
                ) : (
                  <span>sem vantagem de tipo</span>
                )}
              </p>
            </div>
            <Fx />
          </div>
          <div className="face face-back" aria-hidden="true">
            <div className="panel">
              <p className="back-head">
                <strong>
                  <LogoMark className="back-mark" />
                  devdeck
                </strong>
                <span>@{card.login}</span>
              </p>
              <div className="back-radar" dangerouslySetInnerHTML={{ __html: radar }} />
              <p className="back-species">
                {card.codex.length === 0
                  ? "Nenhuma espécie ainda"
                  : card.codex.map((e) => (
                      <span key={e.name} className="sp">
                        <i style={{ background: e.color ?? "var(--t-neutro)" }} />
                        {e.name} <span className="lv">nv {e.level}</span>
                      </span>
                    ))}
              </p>
              <div className="year">
                <p className="year-label">
                  <span>últimos 12 meses</span>
                  <span>{holes.active} dias</span>
                </p>
                <div className="holes">
                  {Array.from({ length: holes.offset }, (_, i) => <i key={`o${i}`} className="o" />)}
                  {holes.days.map((on, i) => <i key={i} className={on ? "p" : undefined} />)}
                </div>
              </div>
              <p className="back-foot">Um furo para cada dia com contribuição pública</p>
              <p className="back-version">{card.rulesVersion}</p>
            </div>
          </div>
        </div>
      </div>
      {flipButton && (
        <button type="button" className="btn btn-quiet" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}>
          <Icon name="flip" />
          {flipped ? "Ver a frente" : "Virar a carta"}
        </button>
      )}
    </div>
  );
}

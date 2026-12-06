"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { CardModel, ElementType, GithubSnapshot } from "@/lib/types";
import { CYCLE } from "@/lib/rules/element";
import { calendarHoles, topMoves } from "@/lib/card/view";
import { LogoMark } from "@/components/layout/Nav";
import { Icon } from "@/components/ui/Sprite";

const RAR = { comum: ["comum", 1], rara: ["rara", 2], lendaria: ["lendária", 3] } as const;
const STAGES = ["bit", "byte", "kilobyte", "megabyte", "gigabyte", "terabyte"] as const;
const SHORT: Record<string, string> = { constancia: "constância" };

function neighbours(t: ElementType) {
  if (t === "neutro") return null;
  const i = CYCLE.indexOf(t);
  return { beats: CYCLE[(i + 1) % CYCLE.length], losesTo: CYCLE[(i + CYCLE.length - 1) % CYCLE.length] };
}

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function identiconCells(login: string) {
  const next = rng(hash(login));
  const cells: Array<[number, number]> = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++)
      if (next() > 0.45) {
        cells.push([x, y]);
        if (x < 2) cells.push([4 - x, y]);
      }
  return cells;
}

function Identicon({ login }: { login: string }) {
  return (
    <svg viewBox="0 0 70 70" aria-hidden="true" fill="currentColor">
      {identiconCells(login).map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x * 14} y={y * 14} width="14" height="14" />
      ))}
    </svg>
  );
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

const Holo = () => <span className="holo" aria-hidden="true" />;

export function Card({
  card,
  calendar,
  dex,
  size = "full",
  label,
}: {
  card: CardModel;
  calendar: GithubSnapshot["lastYear"]["calendar"];
  dex: string;
  size?: "full" | "hero";
  label?: string;
}) {
  const [flipped, setFlipped] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { stage } = card.evolution;
  const tier = card.rarity.tier;
  const prev = STAGES.indexOf(stage) > 0 ? `, evolui de ${STAGES[STAGES.indexOf(stage) - 1]}` : "";
  const nb = neighbours(card.type);
  const holes = calendarHoles(calendar);
  const title = card.name ?? `@${card.login}`;

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--hx", `${Math.round(x * 100)}%`);
    el.style.setProperty("--hy", `${Math.round(y * 100)}%`);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--ry", `${((x - 0.5) * 10).toFixed(1)}deg`);
      el.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(1)}deg`);
    }
  }
  function onLeave() {
    ref.current?.style.removeProperty("--ry");
    ref.current?.style.removeProperty("--rx");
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
              {tier === "lendaria" && <Holo />}
              <p className="c-stageline">
                <span>
                  {stage}
                  {prev}
                </span>
                <RarityTag tier={tier} />
              </p>
              <p className="c-title">
                <strong>{title}</strong>
                <span className="c-ovr">
                  <b>{card.ovr}</b>ovr
                </span>
              </p>
              <div className="c-art">
                {tier === "rara" && <Holo />}
                {card.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno, sem otimização
                  <img className="c-avatar" src={`${card.avatarUrl}${card.avatarUrl.includes("?") ? "&" : "?"}s=160`} alt="" width={80} height={80} />
                ) : (
                  <Identicon login={card.login} />
                )}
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
              <dl className="c-stats">
                {Object.entries(card.stats).map(([k, v]) => (
                  <div key={k}>
                    <dt>{SHORT[k] ?? k}</dt>
                    <dd>
                      <b>{v}</b>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="c-species">
                {card.codex.length === 0
                  ? "Nenhuma espécie ainda"
                  : card.codex.map((e) => (
                      <span key={e.name} className="sp">
                        <i style={{ background: e.color ?? "var(--t-neutro)" }} />
                        {e.name} <span className="lv">nv {e.level}</span>
                      </span>
                    ))}
              </p>
              <p className="c-foot">
                <span className="type-pip">{card.type}</span>
                {nb ? (
                  <>
                    <span>vence {nb.beats}</span>
                    <span>perde para {nb.losesTo}</span>
                  </>
                ) : (
                  <span>sem vantagem de tipo</span>
                )}
              </p>
            </div>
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
      <button type="button" className="btn btn-quiet" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}>
        <Icon name="flip" />
        {flipped ? "Ver a frente" : "Virar a carta"}
      </button>
    </div>
  );
}

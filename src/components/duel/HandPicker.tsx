"use client";

import { useRef, useState, type ReactNode } from "react";
import { STAT_ORDER, type StatKey, type Stats } from "@/lib/types";
import { COUNTERS } from "@/lib/rules/duel";
import { STAT_INFO } from "@/lib/card/view";
import { GlyphField, type FieldHandle } from "@/components/battle/GlyphField";

export function HandPicker({
  stats,
  threats = [],
  seed,
  left,
  right,
}: {
  stats: Stats;
  threats?: StatKey[];
  seed: string;
  left: ReactNode;
  right: ReactNode;
}) {
  const [hand, setHand] = useState<StatKey[]>([]);
  const field = useRef<FieldHandle>(null);
  const slots = useRef<(HTMLLIElement | null)[]>([]);

  const ripple = (from: number, to: number) => {
    for (let i = from; i < to; i++) setTimeout(() => field.current?.pulseFrom(slots.current[i], 0.42), (i - from) * 90);
  };
  const toggle = (s: StatKey) => {
    if (hand.includes(s)) return setHand(hand.filter((x) => x !== s));
    if (hand.length >= 3) return;
    ripple(hand.length, hand.length + 1);
    setHand([...hand, s]);
  };
  const best = () => {
    setHand([...STAT_ORDER].sort((x, y) => stats[y] - stats[x]).slice(0, 3));
    ripple(0, 3);
  };

  return (
    <fieldset className="hand">
      <legend className="sr-only">Sua mão</legend>
      <div className="mesa-set">
        <GlyphField ref={field} seed={seed} />
        <div className="seat seat-a">{left}</div>
        <div className="mesa-center">
          <ol className="hand-slots" aria-label="Ordem das rodadas">
            {[0, 1, 2].map((i) => {
              const s = hand[i];
              return (
                <li
                  key={i}
                  ref={(el) => {
                    slots.current[i] = el;
                  }}
                  className={s ? "slot on" : "slot"}
                >
                  <span className="slot-n">rodada {i + 1}</span>
                  {s ? (
                    <button type="button" onClick={() => toggle(s)} aria-label={`Tirar ${STAT_INFO[s].label} da rodada ${i + 1}`}>
                      <strong>{STAT_INFO[s].label}</strong>
                      <b className="tnum">{stats[s]}</b>
                      <span className="sc-meter" aria-hidden="true">
                        <i style={{ width: `${stats[s]}%` }} />
                      </span>
                    </button>
                  ) : (
                    <span className="slot-empty">vazia</span>
                  )}
                  <input type="hidden" name={`hand${i}`} value={s ?? ""} />
                </li>
              );
            })}
          </ol>
        </div>
        <div className="seat seat-b">{right}</div>
      </div>
      <div className="hand-bar">
        <p className="hand-title" aria-hidden="true">
          Sua mão
        </p>
        <button type="button" className="link-btn" onClick={best}>
          Usar os três maiores
        </button>
      </div>
      <div className="hand-pool">
        {STAT_ORDER.map((s) => {
          const at = hand.indexOf(s);
          const counter = threats.includes(COUNTERS[s]);
          return (
            <button
              key={s}
              type="button"
              className={counter ? "chip-stat is-counter" : "chip-stat"}
              aria-pressed={at >= 0}
              disabled={at < 0 && hand.length >= 3}
              onClick={() => toggle(s)}
            >
              <span className="cs-top">
                <strong>{STAT_INFO[s].label}</strong>
                {counter && <span className="cs-hot">contra-ataque</span>}
              </span>
              <b className="cs-num tnum">{stats[s]}</b>
              <span className="cs-meter" aria-hidden="true">
                <i style={{ width: `${stats[s]}%` }} />
              </span>
              <span className="cs-note">{at >= 0 ? `rodada ${at + 1}` : `vence ${STAT_INFO[COUNTERS[s]].label}`}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

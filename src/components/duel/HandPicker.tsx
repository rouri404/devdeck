"use client";

import { useState } from "react";
import { STAT_ORDER, type StatKey, type Stats } from "@/lib/types";
import { COUNTERS } from "@/lib/rules/duel";
import { STAT_INFO } from "@/lib/card/view";

export function HandPicker({ stats, initial = [], threats = [] }: { stats: Stats; initial?: StatKey[]; threats?: StatKey[] }) {
  const [hand, setHand] = useState<StatKey[]>(initial);
  const toggle = (s: StatKey) => setHand((h) => (h.includes(s) ? h.filter((x) => x !== s) : h.length < 3 ? [...h, s] : h));
  const best = () => setHand([...STAT_ORDER].sort((a, b) => stats[b] - stats[a]).slice(0, 3));

  return (
    <fieldset className="hand">
      <legend className="hand-legend">
        <span>Sua mão</span>
        <button type="button" className="link-btn" onClick={best}>
          Usar os três maiores
        </button>
      </legend>
      <ol className="hand-slots" aria-label="Ordem das rodadas">
        {[0, 1, 2].map((i) => {
          const s = hand[i];
          return (
            <li key={i} className={s ? "slot on" : "slot"}>
              <span className="slot-n">rodada {i + 1}</span>
              {s ? (
                <button type="button" onClick={() => toggle(s)} aria-label={`Tirar ${STAT_INFO[s].label} da rodada ${i + 1}`}>
                  <strong>{STAT_INFO[s].label}</strong>
                  <b className="tnum">{stats[s]}</b>
                </button>
              ) : (
                <span className="slot-empty">escolha um stat</span>
              )}
              <input type="hidden" name={`hand${i}`} value={s ?? ""} />
            </li>
          );
        })}
      </ol>
      <div className="hand-pool">
        {STAT_ORDER.map((s) => {
          const at = hand.indexOf(s);
          return (
            <button
              key={s}
              type="button"
              className={threats.includes(COUNTERS[s]) ? "chip-stat is-counter" : "chip-stat"}
              aria-pressed={at >= 0}
              disabled={at < 0 && hand.length >= 3}
              onClick={() => toggle(s)}
            >
              <span className="cs-top">
                <strong>{STAT_INFO[s].label}</strong>
                <b className="tnum">{stats[s]}</b>
              </span>
              <span className="cs-meter" aria-hidden="true">
                <i style={{ width: `${stats[s]}%` }} />
              </span>
              <span className="cs-note">
                {at >= 0 ? `rodada ${at + 1}` : `contra-ataca ${STAT_INFO[COUNTERS[s]].label}`}
                {at < 0 && threats.includes(COUNTERS[s]) && <span className="cs-hot">, um dos fortes do oponente</span>}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { Element, LiveCard } from "@/lib/rules/match";
import { ElementRing } from "./ElementRing";
import { LiveCardBack, LiveCardFace, cardLabel } from "./LiveCardView";
import { roundText, winText } from "./how-text";
import "@/styles/how.css";

const LANG: Record<string, string> = { Go: "#00add8", Rust: "#dea584", TypeScript: "#3178c6" };
const card = (element: Element, value: number, lang: string): LiveCard => ({ id: `${element}-${value}-${lang}`, element, value, lang, color: LANG[lang] });

const HAND = [card("teste", 6, "Go"), card("bug", 9, "Rust"), card("deploy", 4, "TypeScript"), card("bug", 3, "Go"), card("teste", 11, "Rust")];
const THEM = [card("bug", 7, "Go"), card("teste", 10, "TypeScript"), card("deploy", 8, "Rust")];
const OPTIONS = [card("teste", 3, "Go"), card("bug", 9, "Rust"), card("deploy", 11, "TypeScript")];
const POOL = [card("teste", 5, "Go"), card("bug", 8, "Go"), card("deploy", 6, "Rust"), card("bug", 4, "Rust"), card("bug", 10, "TypeScript")];

const STEPS = ["Escolha", "Revelação", "Vitória"] as const;

export function HowToPlay() {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [mine, setMine] = useState<string | null>(null);
  const [kept, setKept] = useState<string[]>([POOL[0].id, POOL[1].id]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();

  const them = THEM[round % THEM.length];
  const you = OPTIONS.find((c) => c.id === mine) ?? null;
  const res = you ? roundText(you, them) : null;
  const keptCards = POOL.filter((c) => kept.includes(c.id));
  const win = winText(keptCards);
  const hl: Element | null = step === 1 && you && res ? (res.who === "voce" ? you.element : res.who === "oponente" ? them.element : null) : null;

  const go = (i: number) => {
    setStep(i);
    tabs.current[i]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go((step + 1) % 3);
    else if (e.key === "ArrowLeft") go((step + 2) % 3);
    else return;
    e.preventDefault();
  };
  const toggle = (id: string) =>
    setKept((k) => (k.includes(id) ? k.filter((x) => x !== id) : k.length >= 3 ? [...k.slice(1), id] : [...k, id]));

  return (
    <section className="how" aria-labelledby={`${uid}-t`}>
      <div className="how-head">
        <h2 id={`${uid}-t`}>Como a luta funciona</h2>
        <div className="how-tabs" role="tablist" aria-label="Passos" onKeyDown={onKey}>
          {STEPS.map((s, i) => (
            <button
              key={s}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab${i}`}
              aria-selected={step === i}
              aria-controls={`${uid}-p${i}`}
              tabIndex={step === i ? 0 : -1}
              className="how-tab"
              onClick={() => setStep(i)}
            >
              <span className="tnum">{i + 1}</span>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="how-body">
        <div className="how-panel" role="tabpanel" id={`${uid}-p${step}`} aria-labelledby={`${uid}-tab${step}`}>
          {step === 0 && (
            <>
              <p className="how-lead">
                Cinco cartas na mão. Cada uma tem <b>elemento</b>, <b>número</b> de 2 a 12 e uma <b>linguagem</b> do seu Codex. Você tem 15 segundos para escolher; sem escolha, vai uma aleatória.
              </p>
              <ul className="how-row" aria-label="Sua mão">
                {HAND.map((c) => (
                  <li key={c.id}>
                    <button type="button" className={`lc how-card${picked === c.id ? " down" : ""}`} aria-pressed={picked === c.id} aria-label={cardLabel(c)} onClick={() => setPicked(picked === c.id ? null : c.id)}>
                      <span className="how-flip">
                        <LiveCardFace card={c} />
                        <LiveCardBack />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="how-out" aria-live="polite">
                {picked ? "Escolhida. O oponente só vê o verso" : "Toque numa carta"}
              </p>
            </>
          )}

          {step === 1 && (
            <>
              <p className="how-lead">
                As duas cartas viram juntas. O <b>elemento</b> decide primeiro; com o mesmo elemento, vence o <b>número</b> maior. Quem vence guarda a carta.
              </p>
              <div className="how-duel">
                <div className="how-them">
                  <span className="how-cap">Oponente</span>
                  <span className="lc how-card static" aria-label={cardLabel(them)} role="img">
                    <LiveCardFace card={them} />
                  </span>
                </div>
                <div className="how-mine">
                  <span className="how-cap">Você</span>
                  <ul className="how-row" aria-label="Jogue uma carta">
                    {OPTIONS.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          className={`lc how-card${mine === c.id ? ` sel ${res?.who}` : ""}`}
                          aria-pressed={mine === c.id}
                          aria-label={cardLabel(c)}
                          onClick={() => setMine(c.id)}
                        >
                          <LiveCardFace card={c} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className={`how-out${res ? ` ${res.who}` : ""}`} aria-live="polite">
                {res ? res.line : "Jogue uma carta contra a do oponente"}
              </p>
              {res && (
                <button
                  type="button"
                  className="how-link"
                  onClick={() => {
                    setRound((r) => r + 1);
                    setMine(null);
                  }}
                >
                  Outra rodada
                </button>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <p className="how-lead">
                Vence quem guardar <b>três elementos diferentes</b>, ou o <b>mesmo elemento em três linguagens</b>. Empate não guarda carta, e 30 segundos fora da mesa é W.O.
              </p>
              <ul className="how-row" aria-label="Cartas guardadas">
                {POOL.map((c) => (
                  <li key={c.id}>
                    <button type="button" className={`lc how-card small${kept.includes(c.id) ? " kept" : ""}`} aria-pressed={kept.includes(c.id)} aria-label={cardLabel(c)} onClick={() => toggle(c.id)}>
                      <LiveCardFace card={c} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className={`how-out${win.won ? " voce" : ""}`} aria-live="polite">
                {win.line}
                <span className="how-hint">{kept.length < 3 ? ` · ${kept.length} de 3 guardadas` : ""}</span>
              </p>
            </>
          )}

          <div className="how-nav">
            {step > 0 && (
              <button type="button" className="how-link" onClick={() => setStep(step - 1)}>
                Voltar
              </button>
            )}
            {step < 2 && (
              <button type="button" className="btn btn-quiet" onClick={() => setStep(step + 1)}>
                Próximo: {STEPS[step + 1]}
              </button>
            )}
          </div>
        </div>
        <ElementRing hl={hl} />
      </div>
    </section>
  );
}

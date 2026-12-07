"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useRef, useState, type ReactNode } from "react";
import { ChallengeForm } from "@/components/battle/ChallengeForm";
import { LogoMark } from "@/components/layout/LogoMark";
import { Icon } from "@/components/ui/Sprite";
import type { CardView } from "@/lib/card/readout";
import { Card } from "./Card";
import { useStage } from "./CardTable";

function cue(el: Element | null, at: "start" | "end", fn: () => void) {
  const t = el?.getAnimations()[0]?.effect?.getComputedTiming();
  if (!t) return;
  const left = Number(at === "start" ? t.delay : t.endTime) - Number(t.localTime ?? 0);
  if (left < -1500) return;
  const id = setTimeout(fn, Math.max(0, left));
  return () => clearTimeout(id);
}

export function Slot() {
  return <div className="u-slot" aria-hidden="true" />;
}

export function Deal({ login, card, deck }: { login: string; card: Promise<CardView>; deck: ReactNode }) {
  const stage = useStage();
  const [flipped, setFlipped] = useState(false);
  const [settled, setSettled] = useState(false);
  const deal = useRef<HTMLDivElement>(null);

  useEffect(() => cue(deal.current, "end", () => stage?.ripple(0.75)), [stage]);

  useEffect(() => {
    if (settled) return;
    const t = setInterval(() => stage?.ripple(0.45, { text: login }), 1300);
    return () => clearInterval(t);
  }, [settled, login, stage]);

  return (
    <div className="u-deal" ref={deal}>
      <div className="u-hold" ref={stage?.card}>
        <div className="u-back" aria-hidden="true">
          <LogoMark className="card-back-mark" />
          <span className="u-plate">
            <span>@{login}</span>
          </span>
        </div>
        <Suspense fallback={null}>
          <Face card={card} flipped={flipped} settle={setSettled} />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <Actions card={card} login={login} flipped={flipped} flip={() => setFlipped((f) => !f)} deck={deck} />
      </Suspense>
    </div>
  );
}

function Face({ card, flipped, settle }: { card: Promise<CardView>; flipped: boolean; settle: (v: boolean) => void }) {
  const r = use(card);
  const stage = useStage();
  const face = useRef<HTMLDivElement>(null);
  const gold = r.ok && r.card.rarity.tier === "lendaria";
  useEffect(() => settle(true), [settle]);
  useEffect(() => cue(face.current, "start", () => stage?.ripple(1.2, { gold })), [stage, gold]);
  if (!r.ok) return <span className="u-discard" hidden />;
  return (
    <div className="u-face" ref={face}>
      <Card card={r.card} calendar={r.calendar} dex={r.dex} flipped={flipped} flipButton={false} />
    </div>
  );
}

function Actions({ card, login, flipped, flip, deck }: { card: Promise<CardView>; login: string; flipped: boolean; flip: () => void; deck: ReactNode }) {
  const r = use(card);
  const [duel, setDuel] = useState(false);

  useEffect(() => {
    if (duel) document.getElementById("rival")?.focus();
  }, [duel]);

  if (!r.ok) return null;
  return (
    <div className="u-actions">
      <div className="u-actions-row">
        <button className="btn btn-quiet" type="button" onClick={flip} aria-pressed={flipped}>
          <Icon name="flip" />
          {flipped ? "Ver a frente" : "Virar a carta"}
        </button>
        {deck}
        <button className="btn btn-quiet" type="button" onClick={() => setDuel((d) => !d)} aria-expanded={duel} aria-controls="u-duel">
          <Icon name="swords" />
          Desafiar
        </button>
        <Link className="btn btn-quiet" href={`/readme?login=${login}`}>
          <Icon name="file" />
          Pôr no README
        </Link>
      </div>
      <div className="u-duel" id="u-duel" hidden={!duel}>
        <ChallengeForm login={login} label={`Oponente de @${login}`} />
      </div>
    </div>
  );
}

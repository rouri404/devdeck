"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/card/Card";
import { useStage } from "@/components/card/CardTable";
import { LogoMark } from "@/components/layout/LogoMark";
import { Icon } from "@/components/ui/Sprite";
import type { CardModel, GithubSnapshot } from "@/lib/types";

export function Seat({ card, calendar, dex }: { card: CardModel; calendar: GithubSnapshot["lastYear"]["calendar"]; dex: string }) {
  const stage = useStage();
  const face = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const gold = card.rarity.tier === "lendaria";

  useEffect(() => {
    const t = face.current?.getAnimations()[0]?.effect?.getComputedTiming();
    const left = t ? Number(t.delay) - Number(t.localTime ?? 0) : 0;
    const id = setTimeout(() => stage?.ripple(1.2, { gold }), Math.max(0, left));
    return () => clearTimeout(id);
  }, [stage, gold]);

  return (
    <div className="u-deal">
      <div className="u-hold" ref={stage?.card}>
        <div className="u-back" aria-hidden="true">
          <LogoMark className="card-back-mark" />
          <span className="u-plate">
            <span>@{card.login}</span>
          </span>
        </div>
        <div className="u-face" ref={face}>
          <Card card={card} calendar={calendar} dex={dex} flipped={flipped} flipButton={false} />
        </div>
      </div>
      <div className="u-actions">
        <div className="u-actions-row">
          <button
            className="btn btn-quiet"
            type="button"
            aria-pressed={flipped}
            onClick={() => {
              setFlipped((f) => !f);
              stage?.ripple(0.5);
            }}
          >
            <Icon name="flip" />
            {flipped ? "Ver a frente" : "Virar a carta"}
          </button>
        </div>
      </div>
    </div>
  );
}

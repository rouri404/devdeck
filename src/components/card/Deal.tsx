"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useRef, useState, useSyncExternalStore, ViewTransition, type ReactNode, type RefObject } from "react";
import { prefersReduced } from "@/components/battle/fx";
import { CreateTableButton, TrainButton } from "@/components/match/MatchActions";
import { LogoMark } from "@/components/layout/LogoMark";
import { Icon } from "@/components/ui/Sprite";
import type { CardView } from "@/lib/card/readout";
import { sound } from "@/lib/sfx";
import { arrived, arriving, landIn, untilArrived } from "./arrival";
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

const noop = () => () => {};

function Back({ login }: { login: string }) {
  return (
    <div className="u-back" aria-hidden="true">
      <LogoMark className="card-back-mark" />
      <span className="u-plate">
        <span>@{login}</span>
      </span>
    </div>
  );
}

function Hold({ hold, named = true, children }: { hold?: RefObject<HTMLDivElement | null>; named?: boolean; children: ReactNode }) {
  return (
    <ViewTransition name={named ? "dealt" : "auto"} share="dealt" default="none">
      <div className="u-hold" ref={hold}>
        {children}
      </div>
    </ViewTransition>
  );
}

function useLanding(login: string | null, land: () => void, finish = false) {
  useEffect(() => {
    const a = login ? arriving(login) : null;
    if (!a) return;
    if (a.landed) {
      if (finish) arrived();
      return;
    }
    const id = setTimeout(() => {
      a.landed = true;
      if (finish) arrived();
      land();
    }, landIn(a));
    return () => clearTimeout(id);
  }, [login, land, finish]);
}

export function Slot({ arrive }: { arrive?: boolean }) {
  const stage = useStage();
  const login = useSyncExternalStore(noop, () => (arrive ? (arriving()?.login ?? null) : null), () => null);
  const [land] = useState(() => () => {
    stage?.ripple(0.75);
    sound.play("land");
  });
  useLanding(login, land);
  useEffect(() => {
    const a = login ? arriving(login) : null;
    if (a) a.shown = true;
  }, [login]);
  if (!login) return <div className="u-slot" aria-hidden="true" />;
  return (
    <div className="u-deal is-handed">
      <Hold hold={stage?.card}>
        <Back login={login} />
      </Hold>
    </div>
  );
}

export function Deal({ login, card, deck }: { login: string; card: Promise<CardView>; deck: ReactNode }) {
  const [early] = useState(() => untilArrived(login));
  if (early) use(early);
  const stage = useStage();
  const [flipped, setFlipped] = useState(false);
  const [settled, setSettled] = useState(false);
  const deal = useRef<HTMLDivElement>(null);
  const [handed] = useState(() => !!arriving(login));
  const [named] = useState(() => !arriving(login)?.shown);
  const [played, setPlayed] = useState<"dealt" | "done" | null>(null);
  const [land] = useState(() => () => {
    stage?.ripple(0.75);
    sound.play("land");
  });

  useLanding(handed ? login : null, land, true);

  useEffect(() => {
    if (handed) return;
    sound.play("deal");
    const stop = cue(deal.current, "end", land);
    if (!stop && prefersReduced()) land();
    return stop;
  }, [handed, land]);

  useEffect(() => {
    if (settled) return;
    const t = setInterval(() => stage?.ripple(0.45, { text: login }), 1300);
    return () => clearInterval(t);
  }, [settled, login, stage]);

  return (
    <div
      className={`u-deal${handed ? " is-handed" : ""}${played ? ` is-${played}` : ""}`}
      ref={deal}
      onAnimationEnd={(e) => {
        if (e.animationName === "u-rise" && (e.target as Element).classList.contains("u-actions")) setPlayed("done");
        else if (e.animationName === "u-deal-in") setPlayed((p) => p ?? "dealt");
      }}
    >
      <Hold hold={stage?.card} named={named}>
        <Back login={login} />
        <Suspense fallback={null}>
          <Face card={card} flipped={flipped} settle={setSettled} />
        </Suspense>
      </Hold>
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
  useEffect(() => {
    const flip = () => {
      stage?.ripple(1.2, { gold });
      sound.play("flip");
    };
    const stop = cue(face.current, "start", flip);
    if (!stop && prefersReduced() && face.current) flip();
    return stop;
  }, [stage, gold]);
  if (!r.ok) return <span className="u-discard" hidden />;
  return (
    <div className="u-face" ref={face}>
      <Card card={r.card} calendar={r.calendar} dex={r.dex} flipped={flipped} flipButton={false} />
    </div>
  );
}

function Actions({ card, login, flipped, flip, deck }: { card: Promise<CardView>; login: string; flipped: boolean; flip: () => void; deck: ReactNode }) {
  const r = use(card);
  if (!r.ok) return null;
  return (
    <div className="u-actions">
      <div className="u-actions-row">
        <button
          className="btn btn-quiet"
          type="button"
          data-sfx
          onClick={() => {
            sound.play("flip");
            flip();
          }}
          aria-pressed={flipped}
        >
          <Icon name="flip" />
          {flipped ? "Ver a frente" : "Virar a carta"}
        </button>
        {deck}
        <Link className="btn btn-quiet" href={`/readme?login=${login}`}>
          <Icon name="file" />
          Pôr no README
        </Link>
      </div>
      <div className="u-actions-row u-fight">
        <TrainButton login={login} />
        <CreateTableButton />
      </div>
    </div>
  );
}

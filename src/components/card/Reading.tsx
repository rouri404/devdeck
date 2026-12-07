"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { prefersReduced } from "@/components/battle/fx";
import { LoginForm } from "@/components/ui/LoginForm";
import { Icon } from "@/components/ui/Sprite";
import {
  codexSource,
  codexWhy,
  LEVELS,
  OVR_WHY,
  RARITY_LABEL,
  RARITY_PIPS,
  raritySource,
  rarityWhy,
  readFailure,
  readLines,
  problemCopy,
  stageIndex,
  stageSource,
  stageWhy,
  STAT_WHY,
  statSource,
  typeSource,
  typeWhy,
  type CardView,
  type Failure,
  type ProfileView,
} from "@/lib/card/readout";
import { STAT_INFO, topMoves } from "@/lib/card/view";
import { STAT_ORDER } from "@/lib/types";
import { useStage } from "./CardTable";

type Say = (text: string) => void;

export function Reading({ login, profile, card }: { login: string; profile: Promise<ProfileView>; card: Promise<CardView> }) {
  const [said, say] = useState(`Lendo perfil, repositórios e contribuições de @${login} no GitHub`);
  return (
    <>
      <p className="sr-only" role="status">
        {said}
      </p>
      <Suspense fallback={<Waiting login={login} profile={profile} say={say} />}>
        <Result login={login} card={card} say={say} />
      </Suspense>
    </>
  );
}

function Waiting({ login, profile, say }: { login: string; profile: Promise<ProfileView>; say: Say }) {
  return (
    <div className="u-wait">
      <header className="u-head">
        <h1>@{login}</h1>
        <p className="u-sub">Lendo o perfil público no GitHub</p>
      </header>
      <Suspense fallback={<Steps />}>
        <StepsRead profile={profile} say={say} />
      </Suspense>
    </div>
  );
}

type Step = { k: string; v: string; state: "busy" | "queued" | "done" | "fail" | "off" };

const WAITING: Step[] = [
  { k: "perfil", v: "lendo", state: "busy" },
  { k: "repositórios", v: "lendo", state: "busy" },
  { k: "contribuições", v: "lendo", state: "busy" },
  { k: "anos anteriores", v: "na fila", state: "queued" },
];

function stepsOf(p: ProfileView): Step[] {
  if (!p.ok) return WAITING.map((w, i) => (i === 0 ? { k: w.k, v: readFailure(p.code), state: "fail" } : { k: w.k, v: "", state: "off" }));
  const l = readLines(p);
  return [
    { k: "perfil", v: l.perfil, state: "done" },
    { k: "repositórios", v: l.repositorios, state: "done" },
    { k: "contribuições", v: l.contribuicoes, state: "done" },
    p.past.length ? { k: "anos anteriores", v: `lendo ${l.anteriores}`, state: "busy" } : { k: "anos anteriores", v: l.anteriores, state: "done" },
  ];
}

function Steps({ steps = WAITING }: { steps?: Step[] }) {
  return (
    <ol className="u-steps" aria-hidden="true">
      {steps.map((s, i) => (
        <li key={s.k} className={`is-${s.state}`} style={{ "--i": i } as CSSProperties}>
          <span className="u-step-k">{s.k}</span>
          <span className="u-step-v">
            {s.state === "busy" && <Spin />}
            {s.v}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Spin() {
  return (
    <i className="u-spin">
      <span>{".:/=<>{}#".split("").join("\n")}</span>
    </i>
  );
}

function StepsRead({ profile, say }: { profile: Promise<ProfileView>; say: Say }) {
  const p = use(profile);
  const stage = useStage();
  useEffect(() => {
    if (!p.ok) return;
    say(p.past.length ? `Perfil lido. Lendo os anos de ${readLines(p).anteriores}` : "Perfil lido");
    stage?.ripple(0.8, { text: [p.raw.S, p.raw.C365, p.raw.F].join(" ") });
  }, [p, say, stage]);
  return <Steps steps={stepsOf(p)} />;
}

function Result({ login, card, say }: { login: string; card: Promise<CardView>; say: Say }) {
  const r = use(card);
  useEffect(() => {
    if (r.ok) say(`Carta de @${r.card.login}: ${RARITY_LABEL[r.card.rarity.tier]}, tipo ${r.card.type}, estágio ${r.card.evolution.stage}, OVR ${r.card.ovr}`);
    else say(problemCopy(r.code, login, r.resetAt).join(". "));
  }, [r, login, say]);
  if (!r.ok) return <Problem login={login} failure={r} />;
  return <Readout view={r} />;
}

export function Problem({ login, failure }: { login: string; failure: Failure }) {
  const [title, text] = problemCopy(failure.code, login, failure.resetAt);
  return (
    <section className="problem u-problem" aria-labelledby="problem-h">
      <h1 id="problem-h">{title}</h1>
      <p className="lead">{text}</p>
      <div className="problem-form">
        <LoginForm />
      </div>
    </section>
  );
}

type Row = { key: string; label: ReactNode; value: ReactNode; source: string; why: string };

function Ticks({ on, of, gold }: { on: number; of: number; gold?: boolean }) {
  return (
    <span className={`u-ticks${gold ? " gold" : ""}`} aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < on ? "on" : undefined} />
      ))}
    </span>
  );
}

function useRise(to: number, delay: number) {
  const [v, setV] = useState(to);
  useEffect(() => {
    if (prefersReduced()) return;
    let raf = 0;
    let t0 = 0;
    const tick = (t: number) => {
      t0 ||= t;
      const k = Math.min(1, Math.max(0, (t - t0 - delay) / 700));
      setV(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return v;
}

function Num({ to, delay }: { to: number; delay: number }) {
  return <b className="tnum">{useRise(to, delay)}</b>;
}

const RISE = 1080;

function Readout({ view }: { view: Extract<CardView, { ok: true }> }) {
  const { card, historyMissing, fetchedAt } = view;
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();
  const moves = topMoves(card.stats, 2);
  const tier = card.rarity.tier;
  const blank = card.flags.emptyProfile;
  const fetched = new Date(fetchedAt).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });

  const groups: Array<{ title: string; note?: string; about: string; rows: Row[] }> = [
    {
      title: "Carta",
      about: "/about#d-rarity",
      rows: [
        {
          key: "raridade",
          label: "raridade",
          value: (
            <>
              <Ticks on={RARITY_PIPS[tier]} of={3} gold={tier === "lendaria"} />
              {RARITY_LABEL[tier]}
            </>
          ),
          source: raritySource(card),
          why: rarityWhy(card),
        },
        {
          key: "tipo",
          label: "tipo",
          value: (
            <>
              <i className="u-dot" data-type={card.type} aria-hidden="true" />
              {card.type}
            </>
          ),
          source: typeSource(card),
          why: typeWhy(card),
        },
        {
          key: "estagio",
          label: "estágio",
          value: (
            <>
              <Ticks on={stageIndex(card) + 1} of={6} />
              {card.evolution.stage}
            </>
          ),
          source: stageSource(card),
          why: stageWhy(historyMissing),
        },
        { key: "ovr", label: "OVR", value: <Num to={card.ovr} delay={RISE} />, source: "média dos seis stats", why: OVR_WHY },
      ],
    },
    {
      title: "Stats",
      note: moves.length ? "os dois maiores viram golpes" : undefined,
      about: "/about#d-stats",
      rows: STAT_ORDER.map((s, i) => {
        const move = moves.find((m) => m.stat === s);
        return {
          key: s,
          label: STAT_INFO[s].label,
          value: (
            <>
              <Num to={card.stats[s]} delay={RISE + 120 + i * 60} />
              <span className="u-meter" style={{ "--v": card.stats[s] } as CSSProperties} aria-hidden="true" />
            </>
          ),
          source: blank && s === "carisma" ? "zerado na carta em branco" : statSource(s, card.raw),
          why: move ? `${STAT_WHY[s]}. É um dos dois maiores, então vira o golpe ${move.name}` : STAT_WHY[s],
        };
      }),
    },
    {
      title: "Codex",
      note: card.raw.L > card.codex.length ? `${card.codex.length} de ${card.raw.L} linguagens` : undefined,
      about: "/about#d-codex",
      rows: card.codex.map((e) => ({
        key: `cx-${e.name}`,
        label: (
          <>
            <i className="u-dot" style={{ background: e.color ?? "var(--t-neutro)" }} aria-hidden="true" />
            {e.name}
          </>
        ),
        value: (
          <>
            <Ticks on={e.level} of={6} />
            {LEVELS[e.level - 1]}
          </>
        ),
        source: codexSource(e),
        why: codexWhy(e),
      })),
    },
  ];

  const about: Record<string, string> = { tipo: "/about#d-type", estagio: "/about#d-evolution" };
  const notes = [
    blank && "Carta em branco: sem repositórios nem contribuições públicas",
    card.flags.partialData && "Dados parciais: só os 300 repositórios com mais estrelas",
    historyMissing && "Anos anteriores indisponíveis. O XP pode estar abaixo do real",
  ].filter((x): x is string => !!x);
  let row = 0;

  return (
    <div className="u-readout">
      <header className="u-head">
        <h1>@{card.login}</h1>
        <p className="u-sub">
          {card.name && <span>{card.name}</span>}
          <a href={`https://github.com/${card.login}`} rel="noopener noreferrer" target="_blank">
            <Icon name="github" />
            github.com/{card.login}
          </a>
        </p>
      </header>
      {notes.length > 0 && (
        <ul className="u-notes">
          {notes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <div className="u-ficha">
        {groups.map((g, gi) => (
          <section key={g.title} className="u-group" aria-labelledby={`${id}-g${gi}`} style={{ "--i": row } as CSSProperties}>
            <h2 id={`${id}-g${gi}`}>
              {g.title}
              {g.note && <span>{g.note}</span>}
            </h2>
            {g.rows.length === 0 ? (
              <p className="u-empty">Nenhuma linguagem pública</p>
            ) : (
              <ul>
                {g.rows.map((r, ri) => {
                  const on = open === r.key;
                  const more = `${id}-${gi}-${ri}`;
                  return (
                    <li key={r.key} style={{ "--i": row++ } as CSSProperties}>
                      <button type="button" className="u-row" aria-expanded={on} aria-controls={more} onClick={() => setOpen(on ? null : r.key)}>
                        <span className="u-k">{r.label}</span>
                        <span className="u-v">{r.value}</span>
                        <span className="u-s">{r.source}</span>
                        <Icon name="chevron" />
                      </button>
                      <div className="u-more" id={more} hidden={!on}>
                        <p>
                          {r.why}. <Link href={about[r.key] ?? g.about}>Ver a fórmula</Link>
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
      <p className="u-meta">
        Dados públicos de {fetched} (UTC), regras {card.rulesVersion}. A carta mede atividade pública no GitHub, não o valor de uma
        pessoa
      </p>
    </div>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/card/Card";
import { MiniCard } from "@/components/card/MiniCard";
import { CardDown, MainSkeleton, SignIn } from "@/components/me/Gate";
import { YearBars, YearPicker } from "@/components/me/YearBars";
import { dexLine, STAT_INFO, topMoves } from "@/lib/card/view";
import { pickYear, yearChange, yearRows } from "@/lib/me/dashboard";
import { meData } from "@/lib/me/load";
import { STAGES } from "@/lib/rules/evolution";
import { STAT_ORDER } from "@/lib/types";

type Search = Promise<{ [k: string]: string | string[] | undefined }>;

const n = (v: number) => v.toLocaleString("pt-BR");
const RAR = { comum: "comum", rara: "rara", lendaria: "lendária" } as const;

export default function MePage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<MainSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: Search }) {
  const [me, sp] = await Promise.all([meData(), searchParams]);
  if (!me) return <SignIn next="/me" />;
  if (!me.card.ok) return <CardDown code={me.card.code} />;
  const { card, snapshot, history, historyMissing } = me.card;

  const rows = yearRows(snapshot, history);
  const year = pickYear(rows, sp.year);
  const change = yearChange(rows, year);
  const back = sp.side === "back";
  const href = (p: { year?: number; back?: boolean }) => {
    const q = new URLSearchParams();
    const y = p.year ?? year;
    if (y !== rows[rows.length - 1].year) q.set("year", String(y));
    if (p.back ?? back) q.set("side", "back");
    const s = q.toString();
    return s ? `/me?${s}` : "/me";
  };
  const { xp, stage, nextStageXp } = card.evolution;
  const next = STAGES[STAGES.findIndex(([s]) => s === stage) + 1]?.[0];
  const moves = topMoves(card.stats, 2);

  return (
    <>
      <header className="me-head">
        <h1 className="me-title">
          @{card.login} <span>{stage}</span>
        </h1>
        <div className="me-tools">
          <nav className="seg" aria-label="Lado da carta">
            <Link href={href({ back: false })} scroll={false} aria-current={!back ? "true" : undefined}>
              Frente
            </Link>
            <Link href={href({ back: true })} scroll={false} aria-current={back ? "true" : undefined}>
              Verso
            </Link>
          </nav>
          <YearPicker years={rows.map((r) => r.year)} year={year} hrefFor={(y) => href({ year: y })} />
        </div>
      </header>

      <div className="stats me-stats">
        <div className="stat stat-card">
          <p className="stat-l">OVR</p>
          <p className="stat-v tnum">{card.ovr}</p>
          <p className="stat-c">
            {RAR[card.rarity.tier]}, tipo {card.type}
          </p>
          <div className="stat-obj" aria-hidden="true">
            <MiniCard card={card} />
          </div>
        </div>
        <div className="stat">
          <p className="stat-l">Contribuições em {year}</p>
          <p className="stat-v tnum">{change.total === null ? "sem dados" : n(change.total)}</p>
          <p className="stat-c">
            {change.delta === null ? (
              year === rows[0].year ? "primeiro ano no GitHub" : "sem o ano anterior para comparar"
            ) : (
              <>
                <span className={change.delta < 0 ? "down" : "up"}>{change.delta > 0 ? `+${n(change.delta)}` : change.delta < 0 ? `−${n(-change.delta)}` : "0"}</span> vs {year - 1}
              </>
            )}
          </p>
        </div>
        <div className="stat">
          <p className="stat-l">Commits em 365 dias</p>
          <p className="stat-v tnum">{n(snapshot.lastYear.commits)}</p>
          <p className="stat-c">
            <span className="hi">{card.stats.velocidade}</span> de velocidade
          </p>
        </div>
        <div className="stat">
          <p className="stat-l">Experiência</p>
          <p className="stat-v tnum">{n(xp)}</p>
          <p className="stat-c">
            {nextStageXp === null ? (
              "estágio máximo"
            ) : (
              <>
                <span className="hi">{n(nextStageXp - xp)}</span> até {next}
              </>
            )}
          </p>
        </div>
      </div>

      <div className="me-grid">
        <section className="me-stage" aria-label="Sua carta">
          <div className="stage">
            <Card key={back ? "back" : "front"} card={card} calendar={snapshot.lastYear.calendar} dex={dexLine(snapshot)} initialFlipped={back} flipButton={false} />
          </div>
        </section>
        <section className="me-panel" aria-labelledby="me-stats-h">
          <div className="u-block-head">
            <h2 id="me-stats-h">Stats</h2>
            <span>golpes: {moves.map((m) => m.name).join(" e ")}</span>
          </div>
          <dl className="stat-list">
            {STAT_ORDER.map((s) => (
              <div key={s} className="stat-row">
                <dt>{STAT_INFO[s].label}</dt>
                <dd className="stat-value">{card.stats[s]}</dd>
                <dd className="stat-bar" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} className={i < Math.round(card.stats[s] / 10) ? "f" : undefined} />
                  ))}
                </dd>
                <dd className="stat-formula">{STAT_INFO[s].formula(card.raw)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="me-panel" aria-labelledby="me-years-h">
        <div className="u-block-head">
          <h2 id="me-years-h">Contribuições por ano</h2>
          <span>commits, PRs, reviews e issues públicos</span>
        </div>
        <YearBars rows={rows} year={year} metric="total" unit="contribuições" hrefFor={(y) => href({ year: y })} />
        {historyMissing && <p className="me-note">Os anos anteriores não carregaram agora. Tente de novo em alguns minutos</p>}
      </section>
    </>
  );
}

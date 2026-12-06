import { Suspense } from "react";
import { CardDown, MainSkeleton, SignIn } from "@/components/me/Gate";
import { YearBars } from "@/components/me/YearBars";
import { pickYear, yearRows } from "@/lib/me/dashboard";
import { meData } from "@/lib/me/load";
import { STAGES } from "@/lib/rules/evolution";

export const metadata = { title: "Sua evolução no devdeck" };

type Search = Promise<{ [k: string]: string | string[] | undefined }>;
const n = (v: number) => v.toLocaleString("pt-BR");

export default function EvolutionPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<MainSkeleton />}>
      <Evolution searchParams={searchParams} />
    </Suspense>
  );
}

async function Evolution({ searchParams }: { searchParams: Search }) {
  const [me, sp] = await Promise.all([meData(), searchParams]);
  if (!me) return <SignIn next="/me/evolution" />;
  if (!me.card.ok) return <CardDown code={me.card.code} />;
  const { card, snapshot, history, historyMissing } = me.card;
  const rows = yearRows(snapshot, history);
  const year = pickYear(rows, sp.year);
  const { xp, stage, nextStageXp } = card.evolution;
  const si = STAGES.findIndex(([s]) => s === stage);
  const pct = nextStageXp === null ? 100 : Math.round(((xp - STAGES[si][1]) / (nextStageXp - STAGES[si][1])) * 100);
  const accountYears = card.raw.Y ?? 0;

  return (
    <>
      <header className="me-head">
        <h1 className="me-title">
          Evolução <span>{stage}</span>
        </h1>
      </header>
      <section className="me-panel" aria-labelledby="ev-h">
        <div className="u-block-head">
          <h2 id="ev-h">
            {n(xp)} xp
          </h2>
          <span>{nextStageXp === null ? "estágio máximo" : `${n(nextStageXp - xp)} xp até ${STAGES[si + 1][0]}`}</span>
        </div>
        <ol className="evo-steps" aria-label={`Estágio ${si + 1} de 6`}>
          {STAGES.map(([s, min], i) => (
            <li key={s} className={i < si ? "done" : i === si ? "now" : undefined} style={i === si ? ({ "--p": `${pct}%` } as React.CSSProperties) : undefined}>
              {s}
              <span className="tnum">{n(min)}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="me-panel" aria-labelledby="ev-y-h">
        <div className="u-block-head">
          <h2 id="ev-y-h">XP por ano</h2>
          <span>mais {n(100 * accountYears)} xp pelos anos de conta</span>
        </div>
        <YearBars rows={rows} year={year} metric="xp" unit="xp" hrefFor={(y) => (y === rows[rows.length - 1].year ? "/me/evolution" : `/me/evolution?year=${y}`)} />
        {historyMissing && <p className="me-note">Os anos anteriores não carregaram agora, então o XP pode estar abaixo do real</p>}
      </section>
      <section className="me-panel" aria-labelledby="ev-r-h">
        <div className="u-block-head">
          <h2 id="ev-r-h">Como o XP é contado</h2>
        </div>
        <p className="me-rule">
          Cada ano soma os commits (até 5.000), 5 por PR, 3 por review, 2 por issue e 10 por repositório criado. Cada ano de conta no GitHub vale mais 100
        </p>
      </section>
    </>
  );
}

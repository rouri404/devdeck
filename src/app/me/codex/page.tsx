import { Suspense } from "react";
import { CardDown, MainSkeleton, SignIn } from "@/components/me/Gate";
import { speciesSymbol } from "@/lib/card/view";
import { meData } from "@/lib/me/load";
import { buildCodex, CATALOG } from "@/lib/rules/codex";

export const metadata = { title: "Seu Codex no devdeck" };

const LEVELS = ["ovo", "filhote", "jovem", "adulto", "ancião", "mítico"];
const n = (v: number) => v.toLocaleString("pt-BR");
const since = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric", timeZone: "UTC" });

export default function CodexPage() {
  return (
    <Suspense fallback={<MainSkeleton />}>
      <Codex />
    </Suspense>
  );
}

async function Codex() {
  const me = await meData();
  if (!me) return <SignIn next="/me/codex" />;
  if (!me.card.ok) return <CardDown code={me.card.code} />;
  const codex = buildCodex(me.card.snapshot.repos);
  const listed = codex.filter((e) => e.id !== null).length;
  const caught = new Set(codex.map((e) => e.id));
  const missing = CATALOG.filter((c) => !caught.has(c.id));
  const pct = Math.round((listed / CATALOG.length) * 100);

  return (
    <>
      <header className="me-head">
        <h1 className="me-title">
          Codex <span>{codex.length === 1 ? "1 espécie" : `${codex.length} espécies`}</span>
        </h1>
      </header>
      <section className="me-panel" aria-labelledby="cx-h">
        <div className="u-block-head">
          <h2 id="cx-h">Coleção</h2>
          <span>
            {listed} de {CATALOG.length} espécies catalogadas, {pct}%
          </span>
        </div>
        <div className="cx-progress" role="progressbar" aria-valuemin={0} aria-valuemax={CATALOG.length} aria-valuenow={listed} aria-label="Espécies catalogadas">
          <i style={{ width: `${pct}%` }} />
        </div>
      </section>
      {codex.length === 0 ? (
        <p className="me-note">Nenhuma linguagem em repositórios públicos ainda. Cada linguagem usada vira uma espécie aqui</p>
      ) : (
        <ul className="pockets me-pockets">
          {codex.map((e) => (
            <li key={e.name} className="pocket" data-type={e.type}>
              <span className="no">{e.id === null ? "não catalogada" : `nº ${String(e.id).padStart(3, "0")}`}</span>
              <span className="sym" aria-hidden="true">
                {speciesSymbol(e.name)}
              </span>
              <span className="nm">{e.name}</span>
              <span className="lv">
                <span>{LEVELS[e.level - 1]}</span>
                <span aria-label={`nível ${e.level} de 6`}>
                  {Array.from({ length: 6 }, (_, i) => (
                    <i key={i} className={i < e.level ? "f" : undefined} />
                  ))}
                </span>
              </span>
              <span className="cx-meta tnum">
                {e.repos} {e.repos === 1 ? "repo" : "repos"}, {n(e.stars)} ★, desde {since(e.firstSeen)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <section className="me-panel" aria-labelledby="cx-miss-h">
        <div className="u-block-head">
          <h2 id="cx-miss-h">Faltam {missing.length}</h2>
          <span>cada linguagem nova num repositório público entra na coleção</span>
        </div>
        <ul className="cx-missing">
          {missing.map((c) => (
            <li key={c.id} data-type={c.type}>
              <span className="no tnum">nº {String(c.id).padStart(3, "0")}</span>
              <span className="nm">{c.linguistName}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

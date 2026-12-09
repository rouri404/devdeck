import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { CardTable } from "@/components/card/CardTable";
import { Slot } from "@/components/card/Deal";
import { Nav } from "@/components/layout/Nav";
import { CreateTableButton, JoinCodeForm, TrainForm } from "@/components/match/MatchActions";
import { HistoryToggle } from "@/components/me/HistoryToggle";
import { Rival, RowCover } from "@/components/ui/RowLinks";
import { tableOf } from "@/lib/match/repo";
import { DeckCard } from "@/components/me/DeckCard";
import { PanelSkeleton, SignIn } from "@/components/me/Gate";
import { ReadmeCode } from "@/components/me/ReadmeCode";
import { Seat } from "@/components/me/Seat";
import { Icon } from "@/components/ui/Sprite";
import { LEVELS, problemCopy } from "@/lib/card/readout";
import { dexLine } from "@/lib/card/view";
import type { CardResult } from "@/lib/card/data";
import { DECK_LIMIT } from "@/lib/deck/service";
import type { Duel } from "@/lib/duel/service";
import { yearRows } from "@/lib/me/dashboard";
import { meData, type MeData } from "@/lib/me/load";
import { buildCodex, CATALOG } from "@/lib/rules/codex";
import { STAGES } from "@/lib/rules/evolution";

export const metadata: Metadata = { title: "Seus status no devdeck", robots: { index: false } };

const n = (v: number) => v.toLocaleString("pt-BR");
const day = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
const LIVE_MS = 55 * 60 * 1000;
const SHOWN = 4;

export default function MePage() {
  return (
    <>
      <Nav current="/me" />
      <main className="me" id="conteudo">
        <Suspense fallback={<PanelSkeleton />}>
          <Panel />
        </Suspense>
      </main>
    </>
  );
}

async function Panel() {
  const me = await meData();
  if (!me) return <SignIn />;
  const own = me.card.ok ? me.card : null;
  return (
    <>
      <div className="u me-top">
        <CardTable
          lead={<Lead me={me} />}
          table={own ? <Seat card={own.card} calendar={own.snapshot.lastYear.calendar} dex={dexLine(own.snapshot)} /> : <Down card={me.card} login={me.user.login} />}
        />
      </div>
      <Deck me={me} />
      {own && (
        <div className="me-more wrap">
          <Codex own={own} />
          <Evolution own={own} />
          <section className="me-group" id="readme" aria-labelledby="me-readme-h">
            <h2 className="me-h" id="me-readme-h">
              README
            </h2>
            <ReadmeCode login={own.card.login} card={{ rarity: own.card.rarity.tier, type: own.card.type, ovr: own.card.ovr }} />
          </section>
        </div>
      )}
    </>
  );
}

function Down({ card, login }: { card: CardResult; login: string }) {
  const [title, text] = card.ok ? ["", ""] : problemCopy(card.code, login, card.resetAt);
  return (
    <div className="me-down">
      <Slot />
      <p>
        <strong>{title}</strong> {text}
      </p>
    </div>
  );
}

function Lead({ me }: { me: MeData }) {
  const { user, waiting, record } = me;
  return (
    <div className="me-lead">
      <header className="u-head">
        <h1>@{user.login}</h1>
        <p className="u-sub">
          {user.name && <span>{user.name}</span>}
          <Link href={`/u/${user.login}`}>
            <Icon name="card" />
            /u/{user.login}
          </Link>
        </p>
      </header>

      {waiting.length > 0 && (
        <section className="me-group" id="esperando" aria-labelledby="me-wait-h">
          <h2 className="me-h" id="me-wait-h">
            Esperando resposta <span className="tnum">{waiting.length}</span>
          </h2>
          <ul className="me-rows">
            {waiting.slice(0, SHOWN).map((d) => (
              <li key={d.id}>
                <Link className="me-row is-due" href={`/duel/${d.id}`}>
                  <span className="me-who">@{d.challenger.card.login}</span>
                  <span className="me-when tnum">{left(d.expiresAt, me.now)}</span>
                  <span className="me-go">
                    Responder
                    <Icon name="chevron" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {waiting.length > SHOWN && (
            <Link className="me-link" href="/battle">
              Mais {waiting.length - SHOWN} em Batalhas
            </Link>
          )}
        </section>
      )}

      <section className="me-group" id="jogar" aria-labelledby="me-play-h">
        <h2 className="me-h" id="me-play-h">
          Jogar
        </h2>
        {me.card.ok ? (
          <div className="me-play">
            <div className="me-table-new">
              <CreateTableButton className="btn btn-light" />
              <p>Desafio ao vivo por link ou código. Conta no cartel</p>
              <JoinCodeForm />
            </div>
            <TrainForm recent={me.rivals} self={user.login} />
          </div>
        ) : (
          <p className="me-empty">Carta indisponível</p>
        )}
      </section>

      <section className="me-group" id="lutas" aria-labelledby="me-rec-h">
        <h2 className="me-h" id="me-rec-h">
          Cartel
          <span className="me-tally tnum">
            <b>{record.v}</b> {record.v === 1 ? "vitória" : "vitórias"} <b>{record.d}</b> {record.d === 1 ? "derrota" : "derrotas"} <b>{record.e}</b>{" "}
            {record.e === 1 ? "empate" : "empates"}
          </span>
        </h2>
        <Results me={me} />
        <HistoryToggle visible={!me.historyHidden} />
      </section>
    </div>
  );
}

function left(iso: string, now: Date) {
  const h = Math.max(1, Math.round((new Date(iso).getTime() - now.getTime()) / 3_600_000));
  return h >= 48 ? `expira em ${Math.round(h / 24)} dias` : `expira em ${h} h`;
}

type Result = { key: string; rival: string; mode: string; out: { text: string; cls: string }; at: string; href: string | null };

function duelResult(d: Duel, me: string): Result {
  const meIsA = d.challenger.card.login.toLowerCase() === me;
  const w = d.result?.winner;
  const won = (w === "a") === meIsA;
  return {
    key: `d-${d.id}`,
    rival: meIsA ? d.opponent.login : d.challenger.card.login,
    mode: d.mode === "treino" ? "duelo de treino" : "duelo",
    out: w === "empate" ? { text: "empate", cls: "draw" } : won ? { text: "vitória", cls: "won" } : { text: "derrota", cls: "lost" },
    at: d.finishedAt ?? d.createdAt,
    href: `/duel/${d.id}`,
  };
}

function Results({ me }: { me: MeData }) {
  const l = me.user.login.toLowerCase();
  const now = me.now.getTime();
  const rows: Result[] = [
    ...me.matches.map((m) => {
      const side = m.a === l ? "a" : "b";
      return {
        key: `m-${m.id}`,
        rival: side === "a" ? m.b : m.a,
        mode: m.mode === "treino" ? "treino" : "ao vivo",
        out: m.winner === "empate" ? { text: "empate", cls: "draw" } : m.winner === side ? { text: "vitória", cls: "won" } : { text: "derrota", cls: "lost" },
        at: m.finishedAt,
        href: now - new Date(m.finishedAt).getTime() < LIVE_MS ? `/match/${tableOf(m.id)}` : null,
      };
    }),
    ...me.duels.filter((d) => d.status === "concluido").map((d) => duelResult(d, l)),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);

  if (rows.length === 0) return <p className="me-empty">Nenhuma luta</p>;
  return (
    <ul className="me-rows">
      {rows.map((r) => {
        const body = (
          <>
            <span className="me-who">
              <Rival login={r.rival} />
            </span>
            <span className="me-what">{r.mode}</span>
            <span className={`me-out ${r.out.cls}`}>{r.out.text}</span>
            <span className="me-when tnum">{day(r.at)}</span>
          </>
        );
        return (
          <li key={r.key}>
            <div className="me-row">
              {body}
              {r.href && <RowCover href={r.href} label={`Abrir a luta contra @${r.rival}`} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Deck({ me }: { me: MeData }) {
  return (
    <section className="me-deck wrap" id="deck" aria-labelledby="me-deck-h">
      <h2 className="me-h" id="me-deck-h">
        Deck{" "}
        <span className="tnum">
          {me.deck.length} de {DECK_LIMIT}
        </span>
      </h2>
      {me.deck.length === 0 ? (
        <div className="dk-none">
          <span className="dk-ghost" aria-hidden="true" />
          <p>Nenhuma carta guardada. Guarde pela página de qualquer dev</p>
        </div>
      ) : (
        <ul className="dk-list">
          {me.deck.map((e) => (
            <DeckCard key={e.login.toLowerCase()} entry={e} />
          ))}
        </ul>
      )}
    </section>
  );
}

type Own = Extract<CardResult, { ok: true }>;

function Ticks({ on, of }: { on: number; of: number }) {
  return (
    <span className="u-ticks" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < on ? "on" : undefined} />
      ))}
    </span>
  );
}

function Codex({ own }: { own: Own }) {
  const codex = buildCodex(own.snapshot.repos);
  const listed = codex.filter((e) => e.id !== null).length;
  const caught = new Set(codex.map((e) => e.id));
  const missing = CATALOG.filter((c) => !caught.has(c.id));
  return (
    <section className="me-group" id="codex" aria-labelledby="me-codex-h">
      <h2 className="me-h" id="me-codex-h">
        Codex{" "}
        <span className="tnum">
          {listed} de {CATALOG.length}
        </span>
      </h2>
      <span className="me-meter" style={{ "--v": (listed / CATALOG.length) * 100 } as CSSProperties} aria-hidden="true" />
      {codex.length === 0 ? (
        <p className="me-empty">Nenhuma linguagem pública</p>
      ) : (
        <ul className="me-species">
          {codex.map((e) => (
            <li key={e.name}>
              <span className="me-sp">
                <i className="u-dot" style={{ background: e.color ?? "var(--t-neutro)" }} aria-hidden="true" />
                {e.name}
              </span>
              <span className="me-lv" aria-label={`nível ${e.level} de 6, ${LEVELS[e.level - 1]}`}>
                <Ticks on={e.level} of={6} />
                {LEVELS[e.level - 1]}
              </span>
              <span className="me-when tnum">{plural(e.repos, "repo", "repos")}</span>
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && (
        <details className="me-miss">
          <summary>
            Faltam {missing.length}
            <Icon name="chevron" />
          </summary>
          <ul>
            {missing.map((c) => (
              <li key={c.id} data-type={c.type}>
                {c.linguistName}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Evolution({ own }: { own: Own }) {
  const { card, snapshot, history, historyMissing } = own;
  const { xp, stage, nextStageXp } = card.evolution;
  const si = STAGES.findIndex(([s]) => s === stage);
  const next = STAGES[si + 1]?.[0];
  const pct = nextStageXp === null ? 100 : Math.round(((xp - STAGES[si][1]) / (nextStageXp - STAGES[si][1])) * 100);
  const rows = yearRows(snapshot, history);
  const max = Math.max(1, ...rows.map((r) => r.xp ?? 0));
  return (
    <section className="me-group" id="evolucao" aria-labelledby="me-evo-h">
      <h2 className="me-h" id="me-evo-h">
        Evolução <span>{stage}</span>
      </h2>
      <ol className="me-ladder" aria-label={`Estágio ${si + 1} de ${STAGES.length}`}>
        {STAGES.map(([s], i) => (
          <li key={s} className={i < si ? "done" : i === si ? "now" : undefined} style={i === si ? ({ "--p": `${pct}%` } as CSSProperties) : undefined}>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className="me-xp tnum">
        <b>{n(xp)} xp</b> {nextStageXp === null || !next ? "estágio máximo" : `${n(nextStageXp - xp)} até ${next}`}
      </p>
      <ol className="me-years" aria-label="XP por ano" style={{ "--cols": rows.length } as CSSProperties}>
        {rows.map((r) => (
          <li key={r.year} title={r.xp === null ? `${r.year}: sem dados` : `${r.year}: ${n(r.xp)} xp`} className={r.current ? "now" : undefined}>
            <span className="sr-only">{r.xp === null ? `${r.year}: sem dados` : `${r.year}: ${n(r.xp)} xp`}</span>
            <i className={r.xp === null ? "none" : undefined} style={{ "--h": `${r.xp === null ? 100 : Math.max(3, (r.xp / max) * 100)}%` } as CSSProperties} aria-hidden="true" />
          </li>
        ))}
      </ol>
      <p className="me-axis tnum" aria-hidden="true">
        <span>{rows[0].year}</span>
        <span>{rows[rows.length - 1].year}</span>
      </p>
      {historyMissing && <p className="me-empty">Anos anteriores indisponíveis. O XP pode estar abaixo do real</p>}
    </section>
  );
}

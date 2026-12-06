import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/card/Card";
import { LoginForm } from "@/components/ui/LoginForm";
import { Nav } from "@/components/layout/Nav";
import { Icon } from "@/components/ui/Sprite";
import { ChallengeForm } from "@/components/battle/ChallengeForm";
import { DeckToggle } from "@/components/me/DeckToggle";
import { loadCard } from "@/lib/card/data";
import type { LoadErrorCode } from "@/lib/card/service";
import { dexLine, speciesSymbol, STAT_INFO, topMoves } from "@/lib/card/view";
import { CYCLE } from "@/lib/rules/element";
import { STAGES } from "@/lib/rules/evolution";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { STAT_ORDER, type CardModel, type GithubSnapshot } from "@/lib/types";

type Props = { params: Promise<{ login: string }> };

function decode(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const login = normalizeLogin(decode((await params).login));
  return {
    title: isValidLogin(login) ? `@${login} no devdeck` : "devdeck",
    description: isValidLogin(login) ? `A carta colecionável de @${login}, tirada da atividade pública no GitHub` : undefined,
  };
}

export default function CardPage({ params }: Props) {
  return (
    <>
      <Nav />
      <main className="wrap u-main">
        <Suspense fallback={<Loading />}>
          <CardSection params={params} />
        </Suspense>
      </main>
    </>
  );
}

function Loading() {
  return (
    <div className="u-grid" aria-busy="true">
      <div className="stage u-stage">
        <div className="card-skeleton" />
      </div>
      <div className="u-side">
        <p className="u-status" role="status">
          <Icon name="search" />
          Buscando o perfil no GitHub
        </p>
      </div>
    </div>
  );
}

async function CardSection({ params }: Props) {
  const raw = decode((await params).login);
  const login = normalizeLogin(raw);
  if (!isValidLogin(login)) return <Problem title="Esse não parece um usuário do GitHub" text="Logins do GitHub usam letras, números e hífens simples, com até 39 caracteres" />;
  if (raw !== login) redirect(`/u/${login}`);

  const r = await loadCard(login);
  if (!r.ok) return <LoadProblem login={login} code={r.code} resetAt={r.resetAt} />;
  return <CardView card={r.card} snapshot={r.snapshot} historyMissing={r.historyMissing} />;
}

const n = (v: number) => v.toLocaleString("pt-BR");
const RAR = { comum: "comum", rara: "rara", lendaria: "lendária" } as const;
const LEVELS = ["ovo", "filhote", "jovem", "adulto", "ancião", "mítico"];

function typeLine(t: CardModel["type"]) {
  if (t === "neutro") return "tipo neutro, sem vantagem nem desvantagem";
  const i = CYCLE.indexOf(t);
  return `vence ${CYCLE[(i + 1) % CYCLE.length]}, perde para ${CYCLE[(i + CYCLE.length - 1) % CYCLE.length]}`;
}

function CardView({ card, snapshot, historyMissing }: { card: CardModel; snapshot: GithubSnapshot; historyMissing: boolean }) {
  const { xp, stage, nextStageXp } = card.evolution;
  const si = STAGES.findIndex(([s]) => s === stage);
  const prevXp = STAGES[si][1];
  const pct = nextStageXp === null ? 100 : Math.round(((xp - prevXp) / (nextStageXp - prevXp)) * 100);
  const fetched = new Date(snapshot.fetchedAt).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });
  const moves = topMoves(card.stats, 2);
  return (
    <div className="u-grid">
      <div className="stage u-stage">
        <Card card={card} calendar={snapshot.lastYear.calendar} dex={dexLine(snapshot)} />
        <p className="pin p-ovr" aria-hidden="true">média ponderada dos 6 stats</p>
        <p className="pin p-moves" aria-hidden="true">os 2 stats mais altos viram golpes</p>
        <p className="pin p-type" aria-hidden="true">{typeLine(card.type)}</p>
      </div>

      <div className="u-side">
        <header className="u-head">
          <h1>@{card.login}</h1>
          {card.name && <p className="u-name">{card.name}</p>}
          <p className="u-summary">
            <span className="u-chip hi">OVR {card.ovr}</span>
            <span className="u-chip">{RAR[card.rarity.tier]}</span>
            <span className="u-chip" data-type={card.type}>
              <i className="dot" aria-hidden="true" />
              {card.type}
            </span>
            <span className="u-chip">{stage}</span>
            <span className="u-chip">{card.serial}</span>
          </p>
        </header>

        {card.flags.emptyProfile && (
          <p className="note">
            <Icon name="card" />
            <span>Carta em branco: ainda não há repositórios nem contribuições públicas. Toda lenda começa com um git init</span>
          </p>
        )}
        {card.flags.partialData && (
          <p className="note">
            <Icon name="file" />
            <span>Dados parciais: só os 300 repositórios com mais estrelas entraram na conta</span>
          </p>
        )}
        {historyMissing && (
          <p className="note">
            <Icon name="calendar" />
            <span>O histórico de anos anteriores não carregou agora, então o XP pode estar abaixo do real</span>
          </p>
        )}

        <section className="u-block" aria-labelledby="stats-h">
          <div className="u-block-head">
            <h2 id="stats-h">Stats</h2>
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

        <section className="u-block" aria-labelledby="evo-h">
          <div className="u-block-head">
            <h2 id="evo-h">Evolução</h2>
            <span>{nextStageXp === null ? "estágio máximo" : `${n(nextStageXp - xp)} xp até ${STAGES[si + 1][0]}`}</span>
          </div>
          <p className="evo-line">
            <span>
              {stage}, {n(xp)} xp
            </span>
          </p>
          <ol className="evo-steps" aria-label={`Estágio ${si + 1} de 6`}>
            {STAGES.map(([s], i) => (
              <li key={s} className={i < si ? "done" : i === si ? "now" : undefined} style={i === si ? ({ "--p": `${pct}%` } as React.CSSProperties) : undefined}>
                {s}
              </li>
            ))}
          </ol>
        </section>

        <section className="u-block" aria-labelledby="sp-h">
          <div className="u-block-head">
            <h2 id="sp-h">Codex</h2>
            <span>{card.raw.L} {card.raw.L === 1 ? "espécie" : "espécies"}, mostrando as 3 principais</span>
          </div>
          {card.codex.length === 0 ? (
            <p className="muted">Nenhuma linguagem em repositórios públicos ainda</p>
          ) : (
            <ul className="u-pockets">
              {card.codex.map((e) => (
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
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="u-block" aria-label="Batalha">
          <ChallengeForm login={card.login} />
        </section>

        <div className="u-actions">
          <Suspense fallback={null}>
            <DeckToggle login={card.login} />
          </Suspense>
          <a className="btn btn-quiet" href={`https://github.com/${card.login}`} rel="noopener noreferrer" target="_blank">
            <Icon name="at" />
            Ver perfil no GitHub
          </a>
          <Link className="btn btn-quiet" href={`/readme?login=${card.login}`}>
            <Icon name="file" />
            Pôr no README
          </Link>
          <Link className="btn btn-quiet" href="/#top">
            <Icon name="card" />
            Gerar outra carta
          </Link>
        </div>

        <p className="u-meta">
          Calculado com {card.rulesVersion} a partir dos dados públicos de {fetched} (UTC). A carta mede atividade pública
          no GitHub, não o valor de uma pessoa
        </p>
      </div>
    </div>
  );
}

function LoadProblem({ login, code, resetAt }: { login: string; code: LoadErrorCode; resetAt?: string }) {
  const at = resetAt ? new Date(resetAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) : null;
  const copy: Record<LoadErrorCode, [string, string]> = {
    USER_NOT_FOUND: [`Não encontramos @${login} no GitHub`, "Confira se o login está certo. Ele aparece no endereço do perfil, depois de github.com/"],
    ORG_NOT_SUPPORTED: [`@${login} é uma organização`, "Organizações ainda não têm carta. Tente o login de uma pessoa"],
    RATE_LIMITED: [`A carta de @${login} está na fila`, `O GitHub limitou as consultas por agora. Tente de novo${at ? ` depois das ${at} (UTC)` : " em alguns minutos"}`],
    UPSTREAM: ["O GitHub não respondeu agora", "Tente de novo em alguns minutos"],
    BAD_TOKEN: ["O devdeck está sem acesso ao GitHub", "O token do servidor foi recusado. Quem cuida do devdeck precisa gerar outro"],
    NO_TOKEN: ["O devdeck está sem acesso ao GitHub", "Falta configurar o GITHUB_TOKEN no servidor"],
    INVALID_LOGIN: ["Esse não parece um usuário do GitHub", "Logins do GitHub usam letras, números e hífens simples, com até 39 caracteres"],
  };
  return <Problem title={copy[code][0]} text={copy[code][1]} />;
}

function Problem({ title, text }: { title: string; text: string }) {
  return (
    <section className="problem" aria-labelledby="problem-h">
      <h1 id="problem-h">{title}</h1>
      <p className="lead">{text}</p>
      <div className="problem-form">
        <LoginForm />
      </div>
    </section>
  );
}

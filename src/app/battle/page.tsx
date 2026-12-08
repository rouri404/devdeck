import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Nav } from "@/components/layout/Nav";
import { HubArt } from "@/components/battle/HubArt";
import { DuelList } from "@/components/duel/DuelList";
import { ElementRing } from "@/components/match/ElementRing";
import { CreateTableButton, TrainForm } from "@/components/match/MatchActions";
import { MatchList } from "@/components/match/MatchList";
import { Icon } from "@/components/ui/Sprite";
import { currentUser, loginAvailable } from "@/lib/auth/current";
import { loadCard } from "@/lib/card/data";
import { cachedDuels, cachedRecord } from "@/lib/duel/cached";
import { normalizeLogin } from "@/lib/github/login";
import { matchRepo } from "@/lib/match/deps";

export const metadata: Metadata = { title: "Batalhas no devdeck" };

type Search = Promise<{ [k: string]: string | string[] | undefined }>;

export default function BattleHub({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <Nav current="/battle" />
      <main className="wrap b-main hub" id="conteudo">
        <Suspense fallback={<div className="hub-skel" aria-busy="true" />}>
          <Hub searchParams={searchParams} />
        </Suspense>
        <section className="rules" aria-labelledby="rules-t">
          <div>
            <h2 id="rules-t">Como a luta funciona</h2>
            <ul className="rules-list">
              <li>
                <strong>Cinco cartas na mão.</strong> Cada carta tem elemento, número de 2 a 12 e uma linguagem do Codex do dev
              </li>
              <li>
                <strong>Escolha em segredo.</strong> 15 segundos por rodada. Sem escolha, vai uma carta aleatória
              </li>
              <li>
                <strong>Elemento antes de número.</strong> Teste pega bug, bug derruba deploy, deploy atropela teste. Mesmo elemento, vence o número maior
              </li>
              <li>
                <strong>Quem vence guarda a carta.</strong> Empate não guarda nada
              </li>
              <li>
                <strong>Vitória.</strong> Três elementos diferentes guardados, ou o mesmo elemento em três linguagens
              </li>
              <li>
                <strong>Abandono.</strong> 30 segundos fora da mesa é W.O.
              </li>
            </ul>
          </div>
          <ElementRing />
        </section>
      </main>
    </>
  );
}

async function Hub({ searchParams }: { searchParams: Search }) {
  const [user, sp] = await Promise.all([currentUser(), searchParams]);
  const rival = typeof sp.rival === "string" ? normalizeLogin(sp.rival) : "";
  if (!user) return <LoggedOut failed={sp.login} simInvalid={sp.sim === "invalido"} />;

  await io();
  const now = new Date();
  const [me, duels, record, matches] = await Promise.all([
    loadCard(user.login),
    cachedDuels(user.login, now),
    cachedRecord(user.login),
    matchRepo()
      .recent(user.login, 10)
      .catch(() => []),
  ]);
  const mine = (login: string) => login.toLowerCase() === user.login.toLowerCase();
  const waiting = duels.filter((d) => d.status === "pendente" && !mine(d.challenger.card.login));
  const sent = duels.filter((d) => d.status === "pendente" && mine(d.challenger.card.login));
  const recent = duels.filter((d) => d.status !== "pendente").slice(0, 10);
  const rivals = [
    ...new Set(
      [...matches.map((m) => (mine(m.a) ? m.b : m.a)), ...duels.map((d) => (mine(d.challenger.card.login) ? d.opponent.login : d.challenger.card.login))].map((l) => l.toLowerCase()),
    ),
  ].slice(0, 5);

  return (
    <>
      <header className="b-head hub-head">
        <div>
          <h1>Batalhas</h1>
          <p className="lead">Luta ao vivo. Cinco cartas na mão, uma por rodada, as duas viram juntas</p>
        </div>
        <dl className="record" aria-label="Cartel dos desafios">
          <div>
            <dt>vitórias</dt>
            <dd className="tnum">{record.v}</dd>
          </div>
          <div>
            <dt>derrotas</dt>
            <dd className="tnum">{record.d}</dd>
          </div>
          <div>
            <dt>empates</dt>
            <dd className="tnum">{record.e}</dd>
          </div>
        </dl>
      </header>
      {waiting.length > 0 && (
        <div className="hub-waiting">
          <DuelList title="Recebidos" duels={waiting} me={user.login} empty="Nenhum" />
        </div>
      )}
      <section className="hub-new" aria-labelledby="new-t">
        <h2 id="new-t" className="sr-only">
          Nova luta
        </h2>
        {me.ok ? (
          <div className="hub-live">
            <div>
              <h3>Desafio</h3>
              <p>Abre uma mesa e gera um link. Quem entrar pelo link luta com você na hora. Conta no cartel</p>
              <CreateTableButton className="btn btn-light" />
            </div>
            <div>
              <h3>Treino</h3>
              <TrainForm initial={rival} recent={rivals} self={user.login} />
            </div>
          </div>
        ) : (
          <p className="dl-empty">Carta indisponível</p>
        )}
      </section>
      <div className="hub-lists">
        <MatchList title="Últimas lutas" matches={matches} me={user.login} now={now.getTime()} />
        <DuelList title="Últimos duelos" duels={recent} me={user.login} empty="Nenhum" />
        {waiting.length === 0 && sent.length === 0 ? null : (
          <div className="hub-pend">
            {waiting.length === 0 && <DuelList title="Recebidos" duels={waiting} me={user.login} empty="Nenhum" />}
            <DuelList title="Enviados" duels={sent} me={user.login} empty="Nenhum" />
          </div>
        )}
      </div>
    </>
  );
}

function LoggedOut({ failed, simInvalid }: { failed?: string | string[]; simInvalid: boolean }) {
  const can = loginAvailable();
  return (
    <div className="hub-out">
      <div className="hub-out-text">
        <header className="b-head">
          <h1>Batalhas</h1>
          <p className="lead">Duas cartas, seis rodadas, uma por stat</p>
        </header>
        <form className="sim" action="/battle/go">
          <div className="gen-field">
            <Icon name="at" />
            <input name="a" aria-label="Primeiro dev" placeholder="primeiro dev" required spellCheck={false} autoCapitalize="none" />
          </div>
          <span className="sim-vs" aria-hidden="true">
            contra
          </span>
          <div className="gen-field">
            <Icon name="at" />
            <input name="b" aria-label="Segundo dev" placeholder="segundo dev" required spellCheck={false} autoCapitalize="none" />
          </div>
          <button className="btn btn-light" type="submit">
            <Icon name="swords" />
            Simular
          </button>
        </form>
        {simInvalid && <p className="df-error">Login inválido</p>}
        <p className="gen-try">
          Exemplos <Link href="/battle/torvalds/gaearon">torvalds e gaearon</Link> <Link href="/battle/sindresorhus/torvalds">sindresorhus e torvalds</Link>
        </p>
        <section className="hub-login" aria-labelledby="login-t">
          <h2 id="login-t">Luta ao vivo</h2>
          <p>Cinco cartas na mão, 15 segundos por rodada, contra outro dev ou contra o computador. Conta no cartel</p>
          {failed === "falhou" && <p className="df-error">Login não confirmado pelo GitHub</p>}
          {can ? (
            <a className="btn btn-quiet" href="/auth/github?next=/battle">
              <Icon name="github" />
              Entrar com GitHub
            </a>
          ) : (
            <p className="df-hint">Login indisponível neste servidor</p>
          )}
          <p className="df-hint">Só o perfil público. Nenhum acesso a repositórios</p>
        </section>
      </div>
      <HubArt />
    </div>
  );
}

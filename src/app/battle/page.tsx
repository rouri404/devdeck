import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Nav } from "@/components/layout/Nav";
import { HubArt } from "@/components/battle/HubArt";
import { CounterRing } from "@/components/duel/CounterRing";
import { DuelList } from "@/components/duel/DuelList";
import { NewDuelForm } from "@/components/duel/DuelForms";
import { Icon } from "@/components/ui/Sprite";
import { currentUser, loginAvailable } from "@/lib/auth/current";
import { loadCard } from "@/lib/card/data";
import { cachedDuels, cachedRecord } from "@/lib/duel/cached";
import { normalizeLogin } from "@/lib/github/login";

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
            <h2 id="rules-t">Como o duelo é calculado</h2>
            <ul className="rules-list">
              <li>
                <strong>Três rodadas.</strong> A rodada 1 põe o primeiro stat da sua mão contra o primeiro da mão do oponente, e assim por diante
              </li>
              <li>
                <strong>Contra-ataque ×1,2.</strong> Cada stat vence o seguinte no anel. Poder vence carisma, por exemplo
              </li>
              <li>
                <strong>Tipo ×1,15.</strong> A vantagem de tipo da carta vale em todas as rodadas
              </li>
              <li>
                <strong>Embalo ×1,05.</strong> Quem vence uma rodada entra na próxima um pouco mais forte
              </li>
              <li>
                <strong>Placar.</strong> Vence quem levar mais rodadas. Empatou, decide a soma dos valores
              </li>
            </ul>
          </div>
          <CounterRing />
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
  const [me, duels, record] = await Promise.all([loadCard(user.login), cachedDuels(user.login, now), cachedRecord(user.login)]);
  const mine = (login: string) => login.toLowerCase() === user.login.toLowerCase();
  const waiting = duels.filter((d) => d.status === "pendente" && !mine(d.challenger.card.login));
  const sent = duels.filter((d) => d.status === "pendente" && mine(d.challenger.card.login));
  const recent = duels.filter((d) => d.status !== "pendente").slice(0, 10);
  const rivals = [...new Set(duels.map((d) => (mine(d.challenger.card.login) ? d.opponent.login : d.challenger.card.login)).map((l) => l.toLowerCase()))].slice(0, 5);

  return (
    <>
      <header className="b-head hub-head">
        <div>
          <h1>Batalhas</h1>
          <p className="lead">Três stats em ordem. O oponente escolhe sem ver os seus</p>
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
        {me.ok ? <NewDuelForm me={me.card} rival={rival} recent={rivals} /> : (
          <>
            <h2 id="new-t">Novo duelo</h2>
            <p className="dl-empty">Carta indisponível</p>
          </>
        )}
      </section>
      <div className="hub-lists">
        {waiting.length === 0 && <DuelList title="Recebidos" duels={waiting} me={user.login} empty="Nenhum" />}
        <DuelList title="Enviados" duels={sent} me={user.login} empty="Nenhum" />
        <DuelList title="Últimos duelos" duels={recent} me={user.login} empty="Nenhum" />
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
          <h2 id="login-t">Duelos</h2>
          <p>Três stats em ordem contra a mão secreta de outro dev. Conta no cartel</p>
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

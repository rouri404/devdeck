import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { Nav } from "@/components/layout/Nav";
import { MiniCard } from "@/components/card/MiniCard";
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
        <header className="b-head">
          <h1>Batalhas</h1>
          <p className="lead">
            Três stats, em ordem. O oponente escolhe sem ver os seus
          </p>
        </header>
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
                <strong>Contra-ataque ×1,2.</strong> Cada stat vence um outro, seguindo o anel ao lado. Poder contra carisma, por exemplo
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
      <div className="hub-grid">
        <aside className="hub-me">
          {me.ok ? <MiniCard card={me.card} /> : <p className="dl-empty">Carta indisponível</p>}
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
        </aside>
        <section className="hub-new" aria-labelledby="new-t">
          <h2 id="new-t">Novo duelo</h2>
          {me.ok ? <NewDuelForm me={{ login: me.card.login, type: me.card.type, stats: me.card.stats }} rival={rival} recent={rivals} /> : <p className="dl-empty">Carta indisponível</p>}
        </section>
      </div>
      <div className="hub-lists">
        <DuelList title="Recebidos" duels={waiting} me={user.login} empty="Nenhum" />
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
      <section className="hub-login">
        <h2>Entre para duelar</h2>
        <p>
          Só o perfil público. Nenhum acesso a repositórios
        </p>
        {failed === "falhou" && <p className="df-error">Login não confirmado pelo GitHub</p>}
        {can ? (
          <a className="btn btn-light" href="/auth/github?next=/battle">
            <Icon name="github" />
            Entrar com GitHub
          </a>
        ) : (
          <p className="df-hint">Login indisponível neste servidor</p>
        )}
      </section>
      <section className="hub-sim">
        <h2>Comparar duas cartas</h2>
        <p>Seis stats, sem mão e sem login</p>
        <form className="sim" action="/battle/go">
          <div className="gen-field">
            <Icon name="at" />
            <input name="a" aria-label="Primeiro dev" placeholder="primeiro dev" required spellCheck={false} autoCapitalize="none" />
          </div>
          <div className="gen-field">
            <Icon name="at" />
            <input name="b" aria-label="Segundo dev" placeholder="segundo dev" required spellCheck={false} autoCapitalize="none" />
          </div>
          <button className="btn" type="submit">
            <Icon name="swords" />
            Simular
          </button>
        </form>
        {simInvalid && <p className="df-error">Login inválido</p>}
      </section>
    </div>
  );
}

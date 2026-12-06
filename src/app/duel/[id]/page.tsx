import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Suspense } from "react";
import { Nav } from "@/components/layout/Nav";
import { MiniCard } from "@/components/card/MiniCard";
import { AnswerDuelForm } from "@/components/duel/DuelForms";
import { CounterRing } from "@/components/duel/CounterRing";
import { DuelReplay } from "@/components/duel/DuelReplay";
import { CopyLink } from "@/components/ui/CopyLink";
import { Icon } from "@/components/ui/Sprite";
import { currentUser, loginAvailable } from "@/lib/auth/current";
import { loadCard } from "@/lib/card/data";
import { getDuel } from "@/lib/duel/service";
import { kv } from "@/lib/store/kv";

type Params = Promise<{ id: string }>;

export const metadata: Metadata = { title: "Duelo no devdeck" };

export default function DuelPage({ params }: { params: Params }) {
  return (
    <>
      <Nav current="/battle" />
      <main className="wrap b-main" id="conteudo">
        <Suspense fallback={<div className="hub-skel" aria-busy="true" />}>
          <DuelView params={params} />
        </Suspense>
      </main>
    </>
  );
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const until = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });

function FaceDown({ n = 3 }: { n?: number }) {
  return (
    <ol className="played closed" aria-label="Mão virada para baixo">
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="pc">
          <span className="pc-in">
            <span className="pc-back" aria-hidden="true" />
          </span>
        </li>
      ))}
    </ol>
  );
}

async function DuelView({ params }: { params: Params }) {
  const { id } = await params;
  const user = await currentUser();
  await io();
  const d = await getDuel(kv(), id, new Date());
  if (!d) notFound();
  const ch = d.challenger.card;

  if (d.status === "concluido" && d.result && d.opponent.card && d.opponent.hand) {
    return (
      <>
        <header className="b-head">
          <h1>
            @{ch.login} <span>contra</span> @{d.opponent.card.login}
          </h1>
          <p className="lead">{d.mode === "treino" ? "Treino: o oponente jogou no automático e o resultado não entra no cartel" : "Desafio jogado. O resultado já está no cartel dos dois"}</p>
        </header>
        <DuelReplay a={d.challenger} b={{ card: d.opponent.card, hand: d.opponent.hand }} result={d.result} />
        <div className="b-actions duel-actions">
          <CopyLink label="Copiar o link do duelo" />
          <Link className="btn btn-quiet" href={`/battle?rival=${user && same(user.login, ch.login) ? d.opponent.card.login : ch.login}`}>
            <Icon name="swords" />
            {d.mode === "treino" ? `Desafiar @${d.opponent.card.login} de verdade` : "Pedir revanche"}
          </Link>
        </div>
      </>
    );
  }

  const head = (
    <header className="b-head">
      <h1>
        @{ch.login} <span>desafiou</span> @{d.opponent.login}
      </h1>
      <p className="lead">
        {d.status === "expirado" ? "Este desafio expirou sem resposta" : `A mão de @${ch.login} está virada para baixo. O desafio vale até ${until(d.expiresAt)}`}
      </p>
    </header>
  );

  if (d.status === "expirado") {
    return (
      <>
        {head}
        <div className="b-actions">
          <Link className="btn" href="/battle">
            Voltar para as batalhas
          </Link>
        </div>
      </>
    );
  }

  const isOpponent = user && same(user.login, d.opponent.login);
  const isChallenger = user && same(user.login, ch.login);
  const me = isOpponent ? await loadCard(user.login) : null;

  return (
    <>
      {head}
      <div className="pending-grid">
        <div className="pending-side" data-type={ch.type}>
          <MiniCard card={ch} />
          <FaceDown />
        </div>
        <div className="pending-main">
          {isOpponent && me?.ok && (
            <>
              <h2 className="pm-title">Monte a sua resposta</h2>
                            <AnswerDuelForm
                id={d.id}
                me={{ login: me.card.login, type: me.card.type, stats: me.card.stats }}
                rival={{ login: ch.login, name: ch.name, avatarUrl: ch.avatarUrl, type: ch.type, stats: ch.stats, ovr: ch.ovr }}
              />
            </>
          )}
          {isOpponent && me && !me.ok && <p className="df-error">Não conseguimos carregar a sua carta agora. Tente de novo em alguns minutos</p>}
          {isChallenger && (
            <>
              <h2 className="pm-title">Esperando @{d.opponent.login}</h2>
              <p className="df-hint">Mande o link para @{d.opponent.login}. Quando @{d.opponent.login} entrar com o GitHub e escolher a mão, o duelo acontece e o replay aparece aqui</p>
              <div className="b-actions">
                <CopyLink label="Copiar o link do desafio" />
              </div>
            </>
          )}
          {!user && (
            <>
              <h2 className="pm-title">É você, @{d.opponent.login}?</h2>
              <p className="df-hint">Entre com o GitHub para escolher a sua mão e responder</p>
              {loginAvailable() ? (
                <a className="btn btn-light" href={`/auth/github?next=${encodeURIComponent(`/duel/${d.id}`)}`}>
                  <Icon name="github" />
                  Entrar com GitHub
                </a>
              ) : (
                <p className="df-hint">O login ainda não está configurado neste servidor</p>
              )}
            </>
          )}
          {user && !isOpponent && !isChallenger && (
            <>
              <h2 className="pm-title">Este duelo é entre @{ch.login} e @{d.opponent.login}</h2>
              <p className="df-hint">Quando @{d.opponent.login} responder, o replay fica aberto para todo mundo</p>
              <Link className="btn" href={`/battle?rival=${ch.login}`}>
                <Icon name="swords" />
                Desafiar @{ch.login}
              </Link>
            </>
          )}
          <CounterRing />
        </div>
      </div>
    </>
  );
}


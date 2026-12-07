import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Suspense, type ReactNode } from "react";
import { Nav } from "@/components/layout/Nav";
import { MiniCard } from "@/components/card/MiniCard";
import { GlyphField } from "@/components/battle/GlyphField";
import { AnswerDuelForm } from "@/components/duel/DuelForms";
import { DuelReplay } from "@/components/duel/DuelReplay";
import { CardBack, FaceDown } from "@/components/duel/Seats";
import { CopyLink } from "@/components/ui/CopyLink";
import { Icon } from "@/components/ui/Sprite";
import { currentUser, loginAvailable } from "@/lib/auth/current";
import { loadCard } from "@/lib/card/data";
import { cachedDuel } from "@/lib/duel/cached";
import type { CardModel } from "@/lib/types";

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

function Waiting({ challenger, opponent, login, dim, children }: { challenger: CardModel; opponent: CardModel | null; login: string; dim?: boolean; children: ReactNode }) {
  return (
    <div className={`mesa mesa-wait${dim ? " is-dim" : ""}`}>
      <div className="mesa-set">
        <GlyphField seed={`${challenger.login}:${login}`} />
        <div className="seat seat-a">
          <MiniCard card={challenger} />
          <FaceDown />
        </div>
        <div className="mesa-center wait-msg">{children}</div>
        <div className="seat seat-b">{opponent ? <MiniCard card={opponent} /> : <CardBack login={login} />}</div>
      </div>
    </div>
  );
}

async function DuelView({ params }: { params: Params }) {
  const { id } = await params;
  const user = await currentUser();
  await io();
  const d = await cachedDuel(id, new Date());
  if (!d) notFound();
  const ch = d.challenger.card;

  if (d.status === "concluido" && d.result && d.opponent.card && d.opponent.hand) {
    return (
      <>
        <header className="b-head">
          <h1>
            @{ch.login} <span>contra</span> @{d.opponent.card.login}
          </h1>
          <p className="lead">{d.mode === "treino" ? "Treino. Não conta no cartel" : "Desafio concluído. Conta no cartel"}</p>
        </header>
        <DuelReplay a={d.challenger} b={{ card: d.opponent.card, hand: d.opponent.hand }} result={d.result} />
        <div className="b-actions">
          <Link className="btn btn-light" href={`/battle?rival=${user && same(user.login, ch.login) ? d.opponent.card.login : ch.login}`}>
            <Icon name="swords" />
            {d.mode === "treino" ? `Desafiar @${d.opponent.card.login} de verdade` : "Pedir revanche"}
          </Link>
          <CopyLink label="Copiar o link do duelo" />
        </div>
      </>
    );
  }

  const head = (
    <header className="b-head">
      <h1>
        @{ch.login} <span>desafiou</span> @{d.opponent.login}
      </h1>
      <p className="lead">{d.status === "expirado" ? "Desafio expirado" : `Válido até ${until(d.expiresAt)}`}</p>
    </header>
  );

  const isOpponent = !!user && same(user.login, d.opponent.login);
  const isChallenger = !!user && same(user.login, ch.login);
  const them = await loadCard(isOpponent && user ? user.login : d.opponent.login);
  const opp = them.ok ? them.card : null;

  if (d.status === "expirado") {
    return (
      <>
        {head}
        <Waiting challenger={ch} opponent={opp} login={d.opponent.login} dim>
          <h2 className="pm-title">Ninguém respondeu</h2>
          <Link className="btn" href="/battle">
            Voltar para as batalhas
          </Link>
        </Waiting>
      </>
    );
  }

  if (isOpponent) {
    return (
      <>
        {head}
        {opp ? (
          <AnswerDuelForm id={d.id} me={opp} rival={ch} />
        ) : (
          <Waiting challenger={ch} opponent={null} login={d.opponent.login}>
            <p className="df-error">Carta indisponível</p>
          </Waiting>
        )}
      </>
    );
  }

  return (
    <>
      {head}
      <Waiting challenger={ch} opponent={opp} login={d.opponent.login}>
        {isChallenger && (
          <>
            <h2 className="pm-title">Esperando @{d.opponent.login}</h2>
            <p className="df-hint">O replay aparece aqui quando @{d.opponent.login} escolher a mão</p>
            <CopyLink label="Copiar o link do desafio" />
          </>
        )}
        {!user && (
          <>
            <h2 className="pm-title">É você, @{d.opponent.login}?</h2>
            <p className="df-hint">Entre com o GitHub para responder</p>
            {loginAvailable() ? (
              <a className="btn btn-light" href={`/auth/github?next=${encodeURIComponent(`/duel/${d.id}`)}`}>
                <Icon name="github" />
                Entrar com GitHub
              </a>
            ) : (
              <p className="df-hint">Login indisponível neste servidor</p>
            )}
          </>
        )}
        {user && !isChallenger && (
          <>
            <h2 className="pm-title">
              Este duelo é entre @{ch.login} e @{d.opponent.login}
            </h2>
            <p className="df-hint">Quando @{d.opponent.login} responder, o replay fica aberto para todo mundo</p>
            <Link className="btn" href={`/battle?rival=${ch.login}`}>
              <Icon name="swords" />
              Desafiar @{ch.login}
            </Link>
          </>
        )}
      </Waiting>
    </>
  );
}

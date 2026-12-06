import Link from "next/link";
import { Suspense } from "react";
import { DuelList } from "@/components/duel/DuelList";
import { MainSkeleton, SignIn } from "@/components/me/Gate";
import { Icon } from "@/components/ui/Sprite";
import { meData } from "@/lib/me/load";

export const metadata = { title: "Suas batalhas no devdeck" };

export default function BattlesPage() {
  return (
    <Suspense fallback={<MainSkeleton />}>
      <Battles />
    </Suspense>
  );
}

async function Battles() {
  const me = await meData();
  if (!me) return <SignIn next="/me/battles" />;
  const { user, duels, record, waiting } = me;
  const mine = (l: string) => l.toLowerCase() === user.login.toLowerCase();
  const sent = duels.filter((d) => d.status === "pendente" && mine(d.challenger.card.login));
  const done = duels.filter((d) => d.status !== "pendente").slice(0, 20);

  return (
    <>
      <header className="me-head">
        <h1 className="me-title">
          Batalhas <span>{record.v + record.d + record.e} desafios jogados</span>
        </h1>
        <div className="me-tools">
          <Link className="btn btn-light" href="/battle">
            <Icon name="swords" />
            Novo duelo
          </Link>
        </div>
      </header>
      <dl className="record me-record" aria-label="Cartel dos desafios">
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
      <div className="hub-lists me-lists">
        <DuelList title="Esperando você" duels={waiting} me={user.login} empty="Ninguém desafiou você ainda. Mande o link de um duelo para um amigo" />
        <DuelList title="Esperando o oponente" duels={sent} me={user.login} empty="Nenhum desafio em aberto" />
        <DuelList title="Últimos duelos" duels={done} me={user.login} empty="Seus duelos jogados aparecem aqui" />
      </div>
    </>
  );
}

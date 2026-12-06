import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BattleArena } from "@/components/battle/BattleArena";
import { ChallengeForm } from "@/components/battle/ChallengeForm";
import { CopyLink } from "@/components/ui/CopyLink";
import { Nav } from "@/components/layout/Nav";
import { Icon } from "@/components/ui/Sprite";
import { loadCard, type CardResult } from "@/lib/card/data";
import { normalizeLogin } from "@/lib/github/login";
import { battle } from "@/lib/rules/battle";

type Params = Promise<{ a: string; b: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { a, b } = await params;
  return { title: `@${normalizeLogin(decodeURIComponent(a))} contra @${normalizeLogin(decodeURIComponent(b))} no devdeck` };
}

export default function BattlePage({ params }: { params: Params }) {
  return (
    <>
      <Nav current="/battle" />
      <main className="wrap b-main" id="conteudo">
        <Suspense fallback={<Loading />}>
          <BattleSection params={params} />
        </Suspense>
      </main>
    </>
  );
}

function Loading() {
  return (
    <div className="b-loading" aria-busy="true">
      <p className="u-status" role="status">
        <Icon name="swords" />
        Buscando as duas cartas no GitHub
      </p>
    </div>
  );
}

const PROBLEM: Record<string, (login: string) => string> = {
  INVALID_LOGIN: (l) => `"${l}" não parece um usuário do GitHub`,
  USER_NOT_FOUND: (l) => `Não encontramos @${l} no GitHub`,
  ORG_NOT_SUPPORTED: (l) => `@${l} é uma organização, e organizações ainda não têm carta`,
  RATE_LIMITED: () => "O GitHub limitou as consultas por agora. Tente de novo em alguns minutos",
};

async function BattleSection({ params }: { params: Params }) {
  const raw = await params;
  const [la, lb] = [normalizeLogin(decodeURIComponent(raw.a)), normalizeLogin(decodeURIComponent(raw.b))];
  if (la !== raw.a || lb !== raw.b) redirect(`/battle/${la}/${lb}`);
  const [a, b] = await Promise.all([loadCard(la), loadCard(lb)]);
  const bad = [a, b].find((r): r is Extract<CardResult, { ok: false }> => !r.ok);
  if (bad || !a.ok || !b.ok) {
    const msg = bad ? (PROBLEM[bad.code] ?? (() => "Não foi possível falar com o GitHub agora"))(bad.login) : "";
    return (
      <section className="problem">
        <h1>A batalha não pôde começar</h1>
        <p>{msg}</p>
        <ChallengeForm login={a.ok ? la : lb} label="Tentar com outro oponente" />
      </section>
    );
  }
  const result = battle(a.card, b.card);
  return (
    <>
      <header className="b-head">
        <h1>
          @{la} <span>contra</span> @{lb}
        </h1>
        <p className="lead">
          Seis rodadas, uma por stat. O maior valor leva a rodada, e quem tem vantagem de tipo multiplica os stats por 1,15
        </p>
      </header>
      <BattleArena result={result} a={a.card} b={b.card} />
      <div className="u-actions b-actions">
        <Link className="btn btn-light" href={`/battle?rival=${lb}`}>
          <Icon name="swords" />
          Duelar com @{lb} escolhendo a mão
        </Link>
        <Link className="btn btn-quiet" href={`/battle/${lb}/${la}`}>
          <Icon name="swords" />
          Revanche invertida
        </Link>
        <CopyLink />
        <Link className="btn btn-quiet" href={`/u/${la}`}>
          <Icon name="card" />
          Carta de @{la}
        </Link>
        <Link className="btn btn-quiet" href={`/u/${lb}`}>
          <Icon name="card" />
          Carta de @{lb}
        </Link>
      </div>
      <p className="u-meta">
        Calculado com {result.rulesVersion}. Sem sorteio: a mesma dupla sempre dá o mesmo resultado, e inverter os dois inverte o
        resultado. A batalha compara atividade pública no GitHub, não o valor de uma pessoa
      </p>
    </>
  );
}

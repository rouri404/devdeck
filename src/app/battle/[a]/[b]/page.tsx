import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BattleArena } from "@/components/battle/BattleArena";
import { ChallengeForm } from "@/components/battle/ChallengeForm";
import { CopyLink } from "@/components/ui/CopyLink";
import { CreateTableButton, TrainButton } from "@/components/match/MatchActions";
import { Nav } from "@/components/layout/Nav";
import { Icon } from "@/components/ui/Sprite";
import { loadCard, type CardResult } from "@/lib/card/data";
import { normalizeLogin } from "@/lib/github/login";
import { battle } from "@/lib/rules/battle";

type Params = Promise<{ a: string; b: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { a, b } = await params;
  const [la, lb] = [normalizeLogin(decodeURIComponent(a)), normalizeLogin(decodeURIComponent(b))];
  const title = `@${la} contra @${lb} no devdeck`;
  const images = [{ url: `/og?a=${encodeURIComponent(la)}&b=${encodeURIComponent(lb)}`, width: 1200, height: 630 }];
  const description = "Batalha de cartas no devdeck";
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default function BattlePage({ params }: { params: Params }) {
  return (
    <>
      <Nav current="/battle" sound />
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
  INVALID_LOGIN: (l) => `"${l}": login inválido`,
  USER_NOT_FOUND: (l) => `@${l} não existe no GitHub`,
  ORG_NOT_SUPPORTED: (l) => `@${l} é uma organização`,
  RATE_LIMITED: () => "Limite do GitHub atingido. Tente mais tarde",
};

async function BattleSection({ params }: { params: Params }) {
  const raw = await params;
  const [la, lb] = [normalizeLogin(decodeURIComponent(raw.a)), normalizeLogin(decodeURIComponent(raw.b))];
  if (la !== raw.a || lb !== raw.b) redirect(`/battle/${la}/${lb}`);
  const [a, b] = await Promise.all([loadCard(la), loadCard(lb)]);
  const bad = [a, b].find((r): r is Extract<CardResult, { ok: false }> => !r.ok);
  if (bad || !a.ok || !b.ok) {
    const msg = bad ? (PROBLEM[bad.code] ?? (() => "GitHub indisponível"))(bad.login) : "";
    return (
      <section className="problem">
        <h1>Batalha indisponível</h1>
        <p>{msg}</p>
        <ChallengeForm login={a.ok ? la : lb} label="Tentar com outro oponente" />
      </section>
    );
  }
  const result = battle(a.card, b.card);
  const adv = result.typeAdvantage === "a" ? a.card : result.typeAdvantage === "b" ? b.card : null;
  const other = adv === a.card ? b.card : a.card;
  return (
    <>
      <header className="b-head">
        <h1>
          <Link href={`/u/${la}`}>@{la}</Link> <span>contra</span> <Link href={`/u/${lb}`}>@{lb}</Link>
        </h1>
        <p className="lead">
          Seis rodadas, uma por stat. {adv ? `Tipo ${adv.type} vence ${other.type}: @${adv.login} joga com ×1,15` : "Sem vantagem de tipo"}
        </p>
      </header>
      <BattleArena result={result} a={a.card} b={b.card} />
      <div className="b-actions">
        <TrainButton login={lb} className="btn btn-light" />
        <CreateTableButton />
        <Link className="btn btn-quiet" href={`/battle/${lb}/${la}`}>
          <Icon name="flip" />
          Revanche invertida
        </Link>
        <CopyLink />
      </div>
      <p className="u-meta b-meta">
        Regras {result.rulesVersion}, sem sorteio: a mesma dupla sempre dá o mesmo resultado. A batalha compara atividade pública no GitHub, não o valor de uma pessoa
      </p>
    </>
  );
}

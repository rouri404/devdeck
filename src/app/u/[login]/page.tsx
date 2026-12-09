import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";
import { CardTable } from "@/components/card/CardTable";
import { Deal, Slot } from "@/components/card/Deal";
import { Problem, Reading } from "@/components/card/Reading";
import { PublicRecord } from "@/components/card/PublicRecord";
import { Nav } from "@/components/layout/Nav";
import { DeckToggle } from "@/components/me/DeckToggle";
import { getSnapshot, loadCard } from "@/lib/card/data";
import type { CardView, ProfileView } from "@/lib/card/readout";
import type { SnapshotResult } from "@/lib/card/service";
import { dexLine } from "@/lib/card/view";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { buildCard } from "@/lib/rules/card";

type Props = { params: Promise<{ login: string }> };

function decode(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

async function routeOf(params: Props["params"]) {
  const raw = decode((await params).login);
  const login = normalizeLogin(raw);
  if (!isValidLogin(login)) return { kind: "invalid", login: raw } as const;
  return { kind: raw === login ? "ok" : "moved", login } as const;
}

function profileView(r: SnapshotResult): ProfileView {
  if (!r.ok) return { ok: false, code: r.code, resetAt: r.resetAt };
  const s = r.snapshot;
  const at = new Date(s.fetchedAt);
  return {
    ok: true,
    name: s.name,
    since: new Date(s.createdAt).getUTCFullYear(),
    raw: buildCard(s, null, at).raw,
    past: s.contributionYears.filter((y) => y < at.getUTCFullYear()).sort((a, b) => a - b),
  };
}

const read = cache((login: string) => {
  const snapshot = getSnapshot(login);
  return {
    profile: snapshot.then(profileView),
    card: snapshot.then(async (s): Promise<CardView> => {
      if (!s.ok) return { ok: false, code: s.code, resetAt: s.resetAt };
      const r = await loadCard(login);
      if (!r.ok) return { ok: false, code: r.code, resetAt: r.resetAt };
      return { ok: true, card: r.card, calendar: r.snapshot.lastYear.calendar, dex: dexLine(r.snapshot), historyMissing: r.historyMissing, fetchedAt: r.snapshot.fetchedAt };
    }),
  };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const login = normalizeLogin(decode((await params).login));
  if (!isValidLogin(login)) return { title: "devdeck" };
  const title = `@${login} no devdeck`;
  const description = `A carta colecionável de @${login}, tirada da atividade pública no GitHub`;
  const images = [{ url: `/og?u=${login}`, width: 1200, height: 630 }];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default function CardPage({ params }: Props) {
  return (
    <>
      <Nav />
      <main className="u" id="conteudo">
        <CardTable
          lead={
            <Suspense fallback={null}>
              <Lead params={params} />
            </Suspense>
          }
          table={
            <Suspense fallback={<Slot arrive />}>
              <Table params={params} />
            </Suspense>
          }
        />
        <Suspense fallback={null}>
          <Record params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Lead({ params }: Props) {
  const r = await routeOf(params);
  if (r.kind === "moved") redirect(`/u/${r.login}`);
  if (r.kind === "invalid") return <Problem login={r.login} failure={{ ok: false, code: "INVALID_LOGIN" }} />;
  const { profile, card } = read(r.login);
  return <Reading login={r.login} profile={profile} card={card} />;
}

async function Table({ params }: Props) {
  const r = await routeOf(params);
  if (r.kind !== "ok") return <Slot />;
  const deck = (
    <Suspense fallback={null}>
      <DeckToggle login={r.login} />
    </Suspense>
  );
  return <Deal login={r.login} card={read(r.login).card} deck={deck} />;
}

async function Record({ params }: Props) {
  const r = await routeOf(params);
  return r.kind === "ok" ? <PublicRecord login={r.login} /> : null;
}

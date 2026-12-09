import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Nav } from "@/components/layout/Nav";
import { LiveTable, TableShell } from "@/components/match/LiveTable";
import { currentUser, loginAvailable } from "@/lib/auth/current";
import { matchDeps } from "@/lib/match/deps";
import { readMatch } from "@/lib/match/service";
import { matchShare } from "@/lib/og/text";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  await io();
  const r = await readMatch(matchDeps(), id, null);
  const { title, sub: description } = r.ok ? matchShare(r.view) : { title: "Luta ao vivo no devdeck", sub: "Luta de cartas ao vivo no devdeck" };
  const images = [{ url: `/og?m=${encodeURIComponent(id)}`, width: 1200, height: 630 }];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default function MatchPage({ params }: { params: Params }) {
  return (
    <>
      <Nav current="/battle" />
      <main className="wrap b-main lt-main" id="conteudo">
        <Suspense fallback={<TableShell />}>
          <Live params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Live({ params }: { params: Params }) {
  const [{ id }, user] = await Promise.all([params, currentUser()]);
  return <LiveTable id={id} viewer={user?.login ?? null} canLogin={loginAvailable()} />;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Nav } from "@/components/layout/Nav";
import { LiveTable } from "@/components/match/LiveTable";
import { currentUser, loginAvailable } from "@/lib/auth/current";

type Params = Promise<{ id: string }>;

export const metadata: Metadata = { title: "Luta ao vivo no devdeck" };

export default function MatchPage({ params }: { params: Params }) {
  return (
    <>
      <Nav current="/battle" />
      <main className="wrap b-main lt-main" id="conteudo">
        <Suspense fallback={<div className="hub-skel lt-skel" aria-busy="true" />}>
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

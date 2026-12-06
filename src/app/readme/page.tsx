import type { Metadata } from "next";
import { Suspense } from "react";
import { Nav } from "@/components/layout/Nav";
import { ReadmeBuilder } from "@/components/readme/ReadmeBuilder";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export const metadata: Metadata = { title: "A carta no seu README, devdeck" };

type Search = Promise<{ login?: string }>;

export default function ReadmePage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <Nav current="/readme" />
      <main className="wrap b-main" id="conteudo">
        <header className="b-head">
          <h1>A carta no seu README</h1>
          <p className="lead">Escolha as opções e cole o código no README do seu perfil. A imagem tem 400 por 560 e não depende de nenhum outro site</p>
        </header>
        <Suspense fallback={null}>
          <Builder searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Builder({ searchParams }: { searchParams: Search }) {
  const raw = normalizeLogin((await searchParams).login ?? "");
  return <ReadmeBuilder initialLogin={isValidLogin(raw) ? raw : ""} />;
}

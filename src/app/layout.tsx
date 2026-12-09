import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { ScrollState } from "@/components/layout/ScrollState";
import { Sprite } from "@/components/ui/Sprite";
import { Analytics } from "@vercel/analytics/next";
import { Cursor } from "@/components/ui/Cursor";
import { Visit } from "@/components/ui/Visit";
import "@/styles/base.css";
import "@/styles/cursor.css";
import "@/styles/hero.css";
import "@/styles/card.css";
import "@/styles/home.css";
import "@/styles/responsive.css";
import "@/styles/card-page.css";
import "@/styles/battle.css";
import "@/styles/duel.css";
import "@/styles/match.css";
import "@/styles/readme.css";
import "@/styles/doc.css";
import "@/styles/me.css";
import "@/styles/fx.css";
import "@/styles/pop.css";
import "@/styles/how.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://devdeck.cotoo.dev"),
  title: "devdeck: seu GitHub vira uma carta colecionável",
  description: "Cartas colecionáveis geradas a partir de perfis públicos do GitHub, com stats, raridade, lutas ao vivo e carta para o README",
  openGraph: { siteName: "devdeck", locale: "pt_BR", type: "website", images: [{ url: "/og", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preload" href="/assets/fonts/pilcrow-rounded-500.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/assets/fonts/jetbrains-mono-var.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <Sprite />
        <Suspense fallback={null}>
          <ScrollState />
        </Suspense>
        {children}
        <Cursor />
        <Visit />
        <Analytics />
      </body>
    </html>
  );
}

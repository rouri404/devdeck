import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { ShellFrame } from "@/components/me/ShellFrame";
import { Sidebar, SidebarFallback } from "@/components/me/Sidebar";
import { TopBar, TopBarFallback } from "@/components/me/TopBar";

export const metadata: Metadata = { title: "Seu painel no devdeck", robots: { index: false } };

export default function MeLayout({ children }: { children: ReactNode }) {
  return (
    <ShellFrame
      side={
        <Suspense fallback={<SidebarFallback />}>
          <Sidebar />
        </Suspense>
      }
      bar={
        <Suspense fallback={<TopBarFallback />}>
          <TopBar />
        </Suspense>
      }
    >
      {children}
    </ShellFrame>
  );
}

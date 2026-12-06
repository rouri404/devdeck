"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "@/components/ui/Sprite";

type Shell = { collapsed: boolean; toggle: () => void; expand: () => void };
const Ctx = createContext<Shell>({ collapsed: false, toggle: () => {}, expand: () => {} });
export const useShell = () => useContext(Ctx);

const KEY = "dd-side";
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};
const readCollapsed = () => localStorage.getItem(KEY) === "1";
const writeCollapsed = (v: boolean) => {
  localStorage.setItem(KEY, v ? "1" : "0");
  listeners.forEach((f) => f());
};
const expandSide = () => writeCollapsed(false);

export function ShellFrame({ side, bar, children }: { side: ReactNode; bar: ReactNode; children: ReactNode }) {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const path = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const setOpen = (v: boolean) => setOpenAt(v ? path : null);
  useEffect(() => {
    const close = (e: Event) => {
      document.querySelectorAll<HTMLDetailsElement>("details.bar-pop[open]").forEach((d) => {
        if (e.type === "keydown" ? (e as KeyboardEvent).key === "Escape" : !d.contains(e.target as Node)) d.open = false;
      });
      if (e.type === "keydown" && (e as KeyboardEvent).key === "Escape") setOpenAt(null);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <Ctx.Provider value={{ collapsed, toggle: () => writeCollapsed(!collapsed), expand: expandSide }}>
      <div className={`shell${collapsed ? " is-collapsed" : ""}${open ? " is-open" : ""}`} data-hydrated={hydrated || undefined}>
        <a className="skip" href="#me-main">
          Pular para o conteúdo
        </a>
        <aside className="shell-side" id="shell-side" aria-label="Painel">
          {side}
        </aside>
        <div className="shell-scrim" hidden={!open} onClick={() => setOpen(false)} />
        <div className="shell-main">
          <header className="shell-bar">
            <button type="button" className="icon-btn shell-menu" aria-controls="shell-side" aria-expanded={open} aria-label="Abrir o menu do painel" onClick={() => setOpen(true)}>
              <Icon name="panel" />
            </button>
            {bar}
          </header>
          <main className="shell-content" id="me-main">
            {children}
          </main>
        </div>
      </div>
    </Ctx.Provider>
  );
}

export function SideToggle() {
  const { collapsed, toggle } = useShell();
  return (
    <button type="button" className="icon-btn side-toggle" aria-pressed={collapsed} aria-label={collapsed ? "Expandir a barra lateral" : "Recolher a barra lateral"} onClick={toggle}>
      <Icon name="panel" />
    </button>
  );
}

"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const LINE = 120;

export function ScrollState() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const links = [...document.querySelectorAll<HTMLAnchorElement>(".nav-links a, .nav-menu a")];
    const spied: [HTMLAnchorElement, HTMLElement][] = [];
    for (const a of links) {
      const url = new URL(a.href, location.href);
      a.removeAttribute("aria-current");
      if (url.pathname !== location.pathname) continue;
      const target = url.hash ? document.getElementById(url.hash.slice(1)) : null;
      if (target) spied.push([a, target]);
      else if (!url.hash) a.setAttribute("aria-current", "page");
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y > 24) root.setAttribute("data-scrolled", "");
      else if (y < 4) root.removeAttribute("data-scrolled");
      for (const [a, target] of spied) {
        const r = target.getBoundingClientRect();
        if (r.top <= LINE && r.bottom > LINE) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const closeMenu = (e: MouseEvent) => {
      const menu = (e.target as Element).closest?.(".nav-menu");
      if (menu && (e.target as Element).closest("a")) menu.removeAttribute("open");
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", closeMenu);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", closeMenu);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}

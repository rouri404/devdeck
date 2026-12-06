"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function ScrollState() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const y = window.scrollY;
      if (y > 24) root.setAttribute("data-scrolled", "");
      else if (y < 4) root.removeAttribute("data-scrolled");
    };
    const closeMenus = (e: MouseEvent) => {
      const target = e.target as Element;
      for (const d of document.querySelectorAll<HTMLDetailsElement>(".nav-menu[open], .nav-user[open]")) {
        if (!d.contains(target) || target.closest("a")) d.removeAttribute("open");
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("click", closeMenus);
    return () => {
      window.removeEventListener("scroll", update);
      document.removeEventListener("click", closeMenus);
    };
  }, [pathname]);

  return null;
}

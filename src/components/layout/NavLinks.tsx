"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LINKS } from "./links";

const LINE = 120;

export function NavLinks({ current, className = "nav-links" }: { current?: string; className?: string }) {
  const [section, setSection] = useState<string | null>(null);

  useEffect(() => {
    if (current !== "/") return;
    const ids = LINKS.map(([h]) => h).filter((h) => h.startsWith("/#")).map((h) => h.slice(2));
    let frame = 0;
    const update = () => {
      frame = 0;
      const hit = ids.find((id) => {
        const r = document.getElementById(id)?.getBoundingClientRect();
        return r && r.top <= LINE && r.bottom > LINE;
      });
      setSection(hit ?? null);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [current]);

  return (
    <ul className={className}>
      {LINKS.map(([href, label]) => {
        const on = href === current || (href.startsWith("/#") && current === "/" && section === href.slice(2));
        return (
          <li key={href}>
            <Link href={href} aria-current={on ? (href.includes("#") ? "location" : "page") : undefined}>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

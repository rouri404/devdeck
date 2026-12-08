import Link from "next/link";
import { Suspense } from "react";
import { LINKS } from "./links";
import { NavLinks } from "./NavLinks";
import { LogoMark } from "./LogoMark";
import { NavUser, NavUserFallback } from "./NavUser";
import { SoundToggle } from "@/components/ui/SoundToggle";

export function Nav({ current, sound }: { current?: string; sound?: boolean }) {
  return (
    <nav className="nav wrap" aria-label="Principal">
      <div className="nav-bar">
        <Link className="logo" href={current === "/" ? "#top" : "/"}>
          <LogoMark />
          devdeck
        </Link>
        <NavLinks current={current} />
        <div className="nav-end">
          {sound && <SoundToggle />}
          <Suspense fallback={<NavUserFallback />}>
            <NavUser next={current && !current.includes("#") ? current : "/battle"} />
          </Suspense>
          {current !== "/" && (
            <Link className="btn btn-light btn-nav" href="/">
              Gerar carta
            </Link>
          )}
          <details className="nav-menu">
            <summary>Menu</summary>
            <ul>
              {LINKS.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} aria-current={href === current ? "page" : undefined}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </nav>
  );
}

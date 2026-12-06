import Link from "next/link";

export function LogoMark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <use href="#i-mark" />
    </svg>
  );
}

const LINKS: Array<[string, string]> = [
  ["/#deck", "Deck"],
  ["/#codex", "Codex"],
  ["/#battle", "Batalha"],
  ["/readme", "README"],
];

export function Nav({ current }: { current?: string }) {
  return (
    <nav className="nav wrap" aria-label="Principal">
      <div className="nav-bar">
        <Link className="logo" href="/">
          <LogoMark />
          devdeck
        </Link>
        <ul className="nav-links">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <Link href={href} aria-current={href === current ? "page" : undefined}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <Link className="nav-quiet" href="/about" aria-current={current === "/about" ? "page" : undefined}>
          Como calculamos
        </Link>
        <Link className="btn btn-light btn-nav" href="/#top">
          Gerar carta
        </Link>
        <details className="nav-menu">
          <summary>Menu</summary>
          <ul>
            {[...LINKS, ["/about", "Como calculamos"] as [string, string]].map(([href, label]) => (
              <li key={href}>
                <Link href={href} aria-current={href === current ? "page" : undefined}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </nav>
  );
}

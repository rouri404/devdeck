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
  ["/#batalha", "Batalha"],
  ["/readme", "README"],
];

export function Nav() {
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
              <Link href={href}>{label}</Link>
            </li>
          ))}
        </ul>
        <Link className="nav-quiet" href="/sobre">
          Como calculamos
        </Link>
        <Link className="btn btn-light btn-nav" href="/#gerar">
          Gerar carta
        </Link>
        <details className="nav-menu">
          <summary>Menu</summary>
          <ul>
            {[...LINKS, ["/sobre", "Como calculamos"] as [string, string]].map(([href, label]) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </nav>
  );
}

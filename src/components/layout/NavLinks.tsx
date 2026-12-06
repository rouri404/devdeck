import Link from "next/link";
import { LINKS } from "./links";

export function NavLinks({ current, className = "nav-links" }: { current?: string; className?: string }) {
  return (
    <ul className={className}>
      {LINKS.map(([href, label]) => (
        <li key={href}>
          <Link href={href} aria-current={href === current ? "page" : undefined}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

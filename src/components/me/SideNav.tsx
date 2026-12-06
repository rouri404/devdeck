"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Sprite";

import { ME_ITEMS, type SideItem } from "./items";

export function SideNav({ items }: { items: SideItem[] }) {
  const path = usePathname();
  return (
    <ul className="side-nav" aria-labelledby="side-nav-l">
      {items.map((it) => (
        <li key={it.href}>
          <Link href={it.href} aria-current={path === it.href ? "page" : undefined} title={it.label}>
            <Icon name={it.icon} />
            <span className="side-txt">{it.label}</span>
            {it.count != null && <span className="cnt tnum">{it.count}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Crumb() {
  const path = usePathname();
  const it = ME_ITEMS.find((i) => i.href === path) ?? ME_ITEMS[0];
  return (
    <p className="crumb">
      <Icon name={it.icon} />
      {it.label}
    </p>
  );
}

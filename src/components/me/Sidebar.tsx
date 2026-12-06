import Link from "next/link";
import { LogoMark } from "@/components/layout/LogoMark";
import { buildCodex } from "@/lib/rules/codex";
import { meData } from "@/lib/me/load";
import { DevSearch } from "./DevSearch";
import { SideToggle } from "./ShellFrame";
import { ME_ITEMS } from "./items";
import { SideNav } from "./SideNav";

function Brand() {
  return (
    <div className="side-brand">
      <Link className="logo" href="/">
        <LogoMark />
        <span className="side-txt">devdeck</span>
      </Link>
      <SideToggle />
    </div>
  );
}

export function SidebarFallback() {
  return (
    <>
      <Brand />
      <div className="side-skel" aria-hidden="true" />
    </>
  );
}

export async function Sidebar() {
  const me = await meData();
  if (!me) return <Brand />;
  const codex = me.card.ok ? buildCodex(me.card.snapshot.repos).length : null;
  const { v, d, e } = me.record;
  const counts: Record<string, number | null> = { "/me/codex": codex, "/me/battles": v + d + e };
  const own = me.card.ok ? me.card.card : null;
  const suggestions = [...new Set([...me.deck.map((x) => x.login.toLowerCase()), ...me.rivals])].slice(0, 12);

  return (
    <>
      <Brand />
      <DevSearch suggestions={suggestions} />
      <p className="side-label" id="side-nav-l">
        Navegação
      </p>
      <SideNav items={ME_ITEMS.map((it) => ({ ...it, count: counts[it.href] ?? null }))} />
      <p className="side-label" id="side-deck-l">
        Deck
      </p>
      <ul className="side-nav side-deck" aria-labelledby="side-deck-l">
        {own && (
          <li data-type={own.type}>
            <Link href={`/u/${own.login}`} title={`Sua carta pública, OVR ${own.ovr}`}>
              <i className="dot" aria-hidden="true" />
              <span className="side-txt">{own.login}</span>
              <span className="cnt tnum">{own.ovr}</span>
            </Link>
          </li>
        )}
        {me.deck.map((x) => (
          <li key={x.login} data-type={x.type}>
            <Link href={`/u/${x.login}`} title={`@${x.login}, OVR ${x.ovr}`}>
              <i className="dot" aria-hidden="true" />
              <span className="side-txt">{x.login}</span>
              <span className="cnt tnum">{x.ovr}</span>
            </Link>
          </li>
        ))}
      </ul>
      {me.deck.length === 0 && <p className="side-empty side-txt">Guarde cartas de outros devs pelo botão Guardar no deck, na página de cada carta</p>}
    </>
  );
}

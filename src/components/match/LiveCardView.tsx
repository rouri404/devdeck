import type { CSSProperties } from "react";
import type { Element, LiveCard } from "@/lib/rules/match";
import { LogoMark } from "@/components/layout/LogoMark";

export const EL_NAME: Record<Element, string> = { teste: "teste", bug: "bug", deploy: "deploy" };
export const EL_VERB: Record<Element, string> = { teste: "pega", bug: "derruba", deploy: "atropela" };

const PATHS: Record<Element, React.ReactNode> = {
  teste: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <path d="m8 12.4 2.9 2.9L16.2 9" />
    </>
  ),
  bug: (
    <>
      <path d="M8.2 9.2a3.8 3.8 0 0 1 7.6 0" />
      <rect x="7" y="9.2" width="10" height="10.8" rx="5" />
      <path d="M12 12v8M7 13H3.5M7 17l-3 1.6M17 13h3.5M17 17l3 1.6M9.6 5.8 8 3.8M14.4 5.8 16 3.8" />
    </>
  ),
  deploy: (
    <>
      <path d="M12 15.5V3.5M6.5 9 12 3.5 17.5 9" />
      <path d="M4 20.5h16M7.5 17.5h9" />
    </>
  ),
};

export function ElIcon({ el, className = "el-i" }: { el: Element; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {PATHS[el]}
    </svg>
  );
}

export const langName = (lang: string) => (lang.startsWith("neutro-") ? `neutro ${lang.slice(7)}` : lang);
export const cardLabel = (c: LiveCard) => `${EL_NAME[c.element]} ${c.value}, ${langName(c.lang)}`;

export function LiveCardFace({ card }: { card: LiveCard }) {
  return (
    <span className="lc-face" data-el={card.element} style={{ "--lang": card.color } as CSSProperties}>
      <ElIcon el={card.element} className="lc-mark" />
      <span className="lc-top">
        <ElIcon el={card.element} />
        {EL_NAME[card.element]}
      </span>
      <b className="lc-num tnum">{card.value}</b>
      <span className="lc-lang">
        <i />
        {langName(card.lang)}
      </span>
    </span>
  );
}

export function LiveCardBack() {
  return (
    <span className="lc-back">
      <LogoMark className="lc-back-mark" />
    </span>
  );
}

export function Cycle({ className = "cycle" }: { className?: string }) {
  const order: Element[] = ["teste", "bug", "deploy"];
  return (
    <p className={className}>
      {order.map((e, i) => (
        <span key={e} data-el={e}>
          <ElIcon el={e} />
          {e} <small>{EL_VERB[e]}</small> {order[(i + 1) % 3]}
        </span>
      ))}
    </p>
  );
}

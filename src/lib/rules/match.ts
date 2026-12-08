import type { CardModel, StatKey } from "@/lib/types";
import { fnv1a } from "./serial";

export type Element = "teste" | "bug" | "deploy";

export interface LiveCard {
  id: string;
  element: Element;
  value: number;
  lang: string;
  color: string;
}

export const ELEMENTS: readonly Element[] = ["teste", "bug", "deploy"];
export const ELEMENT_BEATS: Record<Element, Element> = { teste: "bug", bug: "deploy", deploy: "teste" };

const ELEMENT_STATS: Record<Element, [StatKey, StatKey]> = {
  teste: ["constancia", "sinergia"],
  bug: ["velocidade", "versatilidade"],
  deploy: ["poder", "carisma"],
};
const SPREAD = [-2, -1, 0, 1, 2];
const NEUTRAL = "#8a8578";
const clamp = (v: number) => Math.max(2, Math.min(12, v));

export function buildDeck(card: CardModel): LiveCard[] {
  const langs = [...card.codex]
    .sort((a, b) => b.level - a.level || b.repos - a.repos)
    .map((e) => ({ name: e.name, color: e.color ?? NEUTRAL }));
  for (let i = 1; langs.length < 3; i++) langs.push({ name: `neutro-${i}`, color: NEUTRAL });
  return ELEMENTS.flatMap((element, k) => {
    const [x, y] = ELEMENT_STATS[element];
    const base = 2 + Math.round(((card.stats[x] + card.stats[y]) / 2 / 99) * 8);
    return SPREAD.map((d, j) => {
      const l = langs[(j + k) % langs.length];
      return { id: `${element}-${j}`, element, value: clamp(base + d), lang: l.name, color: l.color };
    });
  });
}

function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], seed: string): T[] {
  const out = [...items];
  const rnd = mulberry32(fnv1a(seed));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function resolveRound(a: LiveCard, b: LiveCard): "a" | "b" | "empate" {
  if (a.element !== b.element) return ELEMENT_BEATS[a.element] === b.element ? "a" : "b";
  return a.value > b.value ? "a" : b.value > a.value ? "b" : "empate";
}

export function hasWon(kept: LiveCard[]): boolean {
  if (new Set(kept.map((c) => c.element)).size === 3) return true;
  return ELEMENTS.some((e) => new Set(kept.filter((c) => c.element === e).map((c) => c.lang)).size >= 3);
}

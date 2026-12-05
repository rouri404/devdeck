import type { CardModel, ElementType, Stats } from "@/lib/types";

export function makeCard(login: string, type: ElementType, stats: Stats, xp = 1000): CardModel {
  return {
    rulesVersion: "rules@2026.1", login, name: null, avatarUrl: "", serial: "#0000", type, stats, ovr: 0,
    rarity: { tier: "comum", score: 0 }, evolution: { xp, stage: "byte", nextStageXp: 2500 }, codex: [], badges: [],
    flags: { emptyProfile: false, partialData: false, stale: false }, raw: {},
  };
}

const s = (poder: number, constancia: number, velocidade: number, sinergia: number, versatilidade: number, carisma: number): Stats =>
  ({ poder, constancia, velocidade, sinergia, versatilidade, carisma });

/** O deck do mockup, com os stats das regras rules@2026.1. */
export const DECK = [
  makeCard("carla-meetup", "dados", s(54, 59, 81, 81, 50, 66), 9200),
  makeCard("bruno-oss", "metal", s(87, 99, 95, 98, 74, 82), 41800),
  makeCard("ana-bytes", "web", s(16, 38, 77, 29, 33, 27), 610),
  makeCard("davi-lambda", "lambda", s(33, 44, 85, 62, 41, 40), 5200),
  makeCard("exemplo-dev", "metal", s(52, 55, 84, 70, 50, 48), 4120),
];

import type { RarityTier } from "@/lib/types";
import { normLog } from "./normalize";

export const RARITY = { rara: 60, lendaria: 85, minStarsForRare: 1000, minA90ForLegendary: 30 } as const;

/** §4.4: score sem arredondar, faixas e as três travas na ordem. */
export function computeRarity(S: number, A90: number): { tier: RarityTier; score: number } {
  const score = (6 * normLog(S, 5000) + 4 * normLog(A90, 400)) / 10; // em décimos, sem erro de ponto flutuante
  let tier: RarityTier = score >= RARITY.lendaria ? "lendaria" : score >= RARITY.rara ? "rara" : "comum";
  if (S >= RARITY.minStarsForRare && tier === "comum") tier = "rara";
  if (tier === "lendaria" && !(S >= RARITY.minStarsForRare && A90 >= RARITY.minA90ForLegendary)) tier = "rara";
  if (A90 === 0 && tier === "lendaria") tier = "rara";
  return { tier, score };
}

import type { ContributionTotals, HistorySnapshot, Stage } from "@/lib/types";

export const STAGES: ReadonlyArray<[Stage, number]> = [
  ["bit", 0], ["byte", 500], ["kilobyte", 2500], ["megabyte", 10000], ["gigabyte", 30000], ["terabyte", 75000],
];

/** §4.6: XP de um ano civil, com teto de 5.000 commits. */
export function yearXp(t: ContributionTotals): number {
  return Math.min(t.commits, 5000) + t.prs * 5 + t.reviews * 3 + t.issues * 2 + t.reposCreated * 10;
}

/**
 * XP_total = soma dos anos passados do histórico + o ano corrente + 100 × Y.
 * Anos do histórico iguais ou posteriores ao ano corrente são ignorados.
 */
export function totalXp(history: HistorySnapshot | null, currentYear: ContributionTotals, Y: number, nowYear: number): number {
  const past = Object.entries(history?.years ?? {})
    .filter(([y]) => Number(y) < nowYear)
    .reduce((sum, [, t]) => sum + yearXp(t), 0);
  return past + yearXp(currentYear) + 100 * Y;
}

export function stageOf(xp: number): { stage: Stage; nextStageXp: number | null } {
  let i = 0;
  while (i + 1 < STAGES.length && xp >= STAGES[i + 1][1]) i++;
  return { stage: STAGES[i][0], nextStageXp: STAGES[i + 1]?.[1] ?? null };
}

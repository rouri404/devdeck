import { yearXp } from "@/lib/rules/evolution";
import type { ContributionTotals, GithubSnapshot, HistorySnapshot } from "@/lib/types";

export interface YearRow {
  year: number;
  total: number | null;
  xp: number | null;
  current: boolean;
}

const total = (t: ContributionTotals) => t.commits + t.prs + t.reviews + t.issues;

export function yearRows(s: Pick<GithubSnapshot, "contributionYears" | "currentYear" | "fetchedAt">, history: HistorySnapshot | null): YearRow[] {
  const now = new Date(s.fetchedAt).getUTCFullYear();
  const years = [...new Set([...s.contributionYears, now])].filter((y) => y <= now).sort((a, b) => a - b);
  return years.map((year) => {
    const t = year === now ? s.currentYear : history?.years[year];
    return t ? { year, total: total(t), xp: yearXp(t), current: year === now } : { year, total: null, xp: null, current: false };
  });
}

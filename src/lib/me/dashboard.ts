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

export function pickYear(rows: YearRow[], raw: string | string[] | undefined): number {
  const v = Number(Array.isArray(raw) ? raw[0] : raw);
  return rows.some((r) => r.year === v) ? v : rows[rows.length - 1].year;
}

export function yearChange(rows: YearRow[], year: number): { total: number | null; prev: number | null; delta: number | null } {
  const cur = rows.find((r) => r.year === year)?.total ?? null;
  const prev = rows.find((r) => r.year === year - 1)?.total ?? null;
  return { total: cur, prev, delta: cur !== null && prev !== null ? cur - prev : null };
}

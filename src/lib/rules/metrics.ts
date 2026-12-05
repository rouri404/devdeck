import type { GithubSnapshot } from "@/lib/types";

/** Métricas de entrada de §4.1. L vem do Codex e entra à parte. */
export interface Metrics {
  S: number;
  R: number;
  C365: number;
  PR365: number;
  REV365: number;
  ISS365: number;
  AD365: number;
  A90: number;
  F: number;
  Y: number;
}

const DAY = 86_400_000;

/** Data UTC (YYYY-MM-DD) que fica `daysBack` dias antes de `now`. */
function utcDate(now: Date, daysBack = 0): string {
  return new Date(now.getTime() - daysBack * DAY).toISOString().slice(0, 10);
}

/** Anos completos entre a criação da conta e `now`, em UTC. */
function fullYears(createdAt: string, now: Date): number {
  const c = new Date(createdAt);
  let y = now.getUTCFullYear() - c.getUTCFullYear();
  const anniversary = Date.UTC(now.getUTCFullYear(), c.getUTCMonth(), c.getUTCDate(), c.getUTCHours(), c.getUTCMinutes(), c.getUTCSeconds());
  if (now.getTime() < anniversary) y -= 1;
  return Math.max(0, y);
}

export function deriveMetrics(s: GithubSnapshot, now: Date): Metrics {
  const today = utcDate(now);
  const yearStart = utcDate(now, 364);
  const quarterStart = utcDate(now, 89);
  let AD365 = 0;
  let A90 = 0;
  for (const { date, count } of s.lastYear.calendar) {
    if (date < yearStart || date > today) continue;
    if (count > 0) AD365 += 1;
    if (date >= quarterStart) A90 += count;
  }
  return {
    S: s.repos.reduce((sum, r) => sum + r.stars, 0),
    R: s.repoTotalCount,
    C365: s.lastYear.commits,
    PR365: s.lastYear.prs,
    REV365: s.lastYear.reviews,
    ISS365: s.lastYear.issues,
    AD365,
    A90,
    F: s.followers,
    Y: fullYears(s.createdAt, now),
  };
}

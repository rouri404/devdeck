import type { GithubSnapshot, SnapshotRepo } from "@/lib/types";

const zero = { commits: 0, prs: 0, reviews: 0, issues: 0, reposCreated: 0 };

export function makeSnapshot(over: Partial<GithubSnapshot> = {}): GithubSnapshot {
  return {
    schemaVersion: 1,
    fetchedAt: "2026-12-05T12:00:00.000Z",
    githubId: 1,
    login: "teste",
    name: null,
    avatarUrl: "https://avatars.githubusercontent.com/u/1",
    createdAt: "2020-01-01T00:00:00Z",
    followers: 0,
    repoTotalCount: 0,
    partialData: false,
    repos: [],
    lastYear: { ...zero, calendar: [] },
    currentYear: { ...zero },
    contributionYears: [],
    ...over,
  };
}

export function makeRepo(over: Partial<SnapshotRepo> = {}): SnapshotRepo {
  return {
    name: "repo",
    stars: 0,
    isArchived: false,
    createdAt: "2021-01-01T00:00:00Z",
    pushedAt: "2026-11-01T00:00:00Z",
    primaryLanguage: null,
    languages: [],
    ...over,
  };
}

/** Datas YYYY-MM-DD de `days` dias terminando em `end` (inclusive), em UTC. */
export function daysEndingAt(end: string, days: number): string[] {
  const t = Date.parse(`${end}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => new Date(t - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

/**
 * Calendário de 365 dias terminando em `end`: `activeDays` dias ativos no ano,
 * dos quais 60 estão nos últimos 90 dias e somam `recentSum` contribuições.
 */
export function activityCalendar(end: string, activeDays: number, recentSum: number) {
  const year = daysEndingAt(end, 365);
  const recent = new Set(daysEndingAt(end, 90));
  const recentActive = [...recent].slice(0, 60);
  const oldActive = new Set(year.filter((d) => !recent.has(d)).slice(0, activeDays - 60));
  return year.map((date) => {
    const i = recentActive.indexOf(date);
    if (i === 0) return { date, count: recentSum - 59 };
    if (i > 0) return { date, count: 1 };
    return { date, count: oldActive.has(date) ? 3 : 0 };
  });
}

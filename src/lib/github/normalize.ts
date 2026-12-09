import type { ContributionTotals, GithubSnapshot, HistorySnapshot, SnapshotRepo } from "@/lib/types";
import { GithubError } from "./errors";

interface GqlTotals {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalPullRequestReviewContributions: number;
  totalIssueContributions: number;
  totalRepositoryContributions: number;
}
interface GqlRepo {
  name: string;
  stargazerCount: number;
  isArchived: boolean;
  createdAt: string;
  pushedAt: string;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: { totalSize: number; edges: Array<{ size: number; node: { name: string; color: string | null } }> } | null;
}
export interface GqlRepoPage {
  totalCount: number;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  nodes: GqlRepo[];
}
interface GqlUser {
  databaseId: number;
  login: string;
  name: string | null;
  avatarUrl: string;
  createdAt: string;
  followers: { totalCount: number };
  repositories: GqlRepoPage;
  lastYear: GqlTotals & {
    contributionYears: number[];
    contributionCalendar: { weeks: Array<{ contributionDays: Array<{ date: string; contributionCount: number }> }> };
  };
  currentYear: GqlTotals;
}
interface GqlQ1 {
  data?: { owner: { __typename: string } | null; user: GqlUser | null } | null;
}

const totals = (t: GqlTotals): ContributionTotals => ({
  commits: t.totalCommitContributions,
  prs: t.totalPullRequestContributions,
  reviews: t.totalPullRequestReviewContributions,
  issues: t.totalIssueContributions,
  reposCreated: t.totalRepositoryContributions,
});

const repo = (r: GqlRepo): SnapshotRepo => ({
  name: r.name,
  stars: r.stargazerCount,
  isArchived: r.isArchived,
  createdAt: r.createdAt,
  pushedAt: r.pushedAt,
  primaryLanguage: r.primaryLanguage?.name ?? null,
  languages: (r.languages?.edges ?? []).map((e) => ({ name: e.node.name, color: e.node.color, bytes: e.size })),
});

export function userOf(q1: unknown): GqlUser {
  const data = (q1 as GqlQ1)?.data;
  if (data?.owner?.__typename === "Organization") throw new GithubError("ORG_NOT_SUPPORTED", "Organizações ainda não têm carta");
  if (!data?.owner || !data.user) throw new GithubError("USER_NOT_FOUND", "Usuário não encontrado no GitHub");
  const u = data.user;
  if (!u.lastYear?.contributionCalendar || !u.currentYear || !u.repositories || !u.followers) {
    throw new GithubError("UPSTREAM", "O GitHub devolveu uma resposta incompleta");
  }
  return u;
}

type GqlPart = GqlTotals & Pick<GqlUser["lastYear"], "contributionCalendar">;

// Monta, a partir dos pedaços, a mesma resposta que a consulta única daria.
export function joinPeriods(profile: unknown, parts: unknown[], inCurrentYear: boolean[]): unknown {
  const data = (profile as { data?: { owner: { __typename: string } | null; user: (GqlUser & { years: { contributionYears: number[] } }) | null } }).data;
  if (!data?.user) return profile;
  const got = parts.map((p) => {
    const part = (p as { data?: { user?: { part?: GqlPart } | null } }).data?.user?.part;
    if (!part) throw new GithubError("UPSTREAM", "O GitHub devolveu uma resposta incompleta");
    return part;
  });
  const sum = (list: GqlPart[]) =>
    Object.fromEntries(
      (["totalCommitContributions", "totalPullRequestContributions", "totalPullRequestReviewContributions", "totalIssueContributions", "totalRepositoryContributions"] as const).map((k) => [
        k,
        list.reduce((n, p) => n + p[k], 0),
      ]),
    ) as unknown as GqlTotals;
  const days = new Map<string, number>();
  for (const p of got) for (const w of p.contributionCalendar.weeks) for (const d of w.contributionDays) days.set(d.date, (days.get(d.date) ?? 0) + d.contributionCount);
  const contributionDays = [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, contributionCount]) => ({ date, contributionCount }));
  return {
    data: {
      ...data,
      user: {
        ...data.user,
        lastYear: { ...sum(got), contributionYears: data.user.years.contributionYears, contributionCalendar: { weeks: [{ contributionDays }] } },
        currentYear: sum(got.filter((_, i) => inCurrentYear[i])),
      },
    },
  };
}

export function toSnapshot(q1: unknown, extraRepoPages: GqlRepoPage[], now: Date): GithubSnapshot {
  const u = userOf(q1);
  const pages = [u.repositories, ...extraRepoPages];
  return {
    schemaVersion: 1,
    fetchedAt: now.toISOString(),
    githubId: u.databaseId,
    login: u.login,
    name: u.name,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
    followers: u.followers.totalCount,
    repoTotalCount: u.repositories.totalCount,
    partialData: pages.at(-1)!.pageInfo.hasNextPage,
    repos: pages.flatMap((p) => p.nodes.map(repo)),
    lastYear: {
      ...totals(u.lastYear),
      calendar: u.lastYear.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))),
    },
    currentYear: totals(u.currentYear),
    contributionYears: u.lastYear.contributionYears,
  };
}

export function toHistory(q2: unknown, now: Date): HistorySnapshot {
  const user = (q2 as { data?: { user?: Record<string, GqlTotals> | null } })?.data?.user ?? {};
  const years: Record<number, ContributionTotals> = {};
  for (const [alias, t] of Object.entries(user)) {
    const m = /^y(\d{4})$/.exec(alias);
    if (m && t) years[Number(m[1])] = totals(t);
  }
  return { fetchedAt: now.toISOString(), years };
}

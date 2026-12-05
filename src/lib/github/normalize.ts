import type { ContributionTotals, GithubSnapshot, HistorySnapshot, SnapshotRepo } from "@/lib/types";
import { GithubError } from "./errors";

// Formato das respostas de §6.5, só com os campos que usamos.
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

/** Confere o dono antes de qualquer outra coisa: organização e login inexistente têm erros próprios. */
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

/** Normaliza a Q1 e as páginas extras de repositórios no GithubSnapshot de §7.2. */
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

/** Normaliza a Q2: um alias y{ano} por ano. */
export function toHistory(q2: unknown, now: Date): HistorySnapshot {
  const user = (q2 as { data?: { user?: Record<string, GqlTotals> | null } })?.data?.user ?? {};
  const years: Record<number, ContributionTotals> = {};
  for (const [alias, t] of Object.entries(user)) {
    const m = /^y(\d{4})$/.exec(alias);
    if (m && t) years[Number(m[1])] = totals(t);
  }
  return { fetchedAt: now.toISOString(), years };
}

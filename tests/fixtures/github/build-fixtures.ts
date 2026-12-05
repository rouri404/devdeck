// Gera as respostas fictícias da API GraphQL no formato exato das consultas de §6.5.
// Rodar: pnpm tsx tests/fixtures/github/build-fixtures.ts
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ContributionTotals, GithubSnapshot, SnapshotRepo } from "@/lib/types";
import { exemploDevHistory, exemploDevSnapshot } from "../snapshots/exemplo-dev";

const dir = import.meta.dirname;
const save = (name: string, data: unknown) => writeFileSync(join(dir, name), JSON.stringify(data, null, 2) + "\n");
const rateLimit = { cost: 1, remaining: 4990, resetAt: "2026-12-05T13:00:00Z" };

const totals = (t: ContributionTotals) => ({
  totalCommitContributions: t.commits,
  totalPullRequestContributions: t.prs,
  totalPullRequestReviewContributions: t.reviews,
  totalIssueContributions: t.issues,
  totalRepositoryContributions: t.reposCreated,
});

const repoNode = (r: SnapshotRepo) => ({
  name: r.name,
  stargazerCount: r.stars,
  isArchived: r.isArchived,
  createdAt: r.createdAt,
  pushedAt: r.pushedAt,
  primaryLanguage: r.primaryLanguage ? { name: r.primaryLanguage, color: r.languages.find((l) => l.name === r.primaryLanguage)?.color ?? null } : null,
  languages: { totalSize: r.languages.reduce((s, l) => s + l.bytes, 0), edges: r.languages.map((l) => ({ size: l.bytes, node: { name: l.name, color: l.color } })) },
});

/** Semanas de domingo a sábado, como o contributionCalendar devolve. */
function weeks(calendar: GithubSnapshot["lastYear"]["calendar"]) {
  const out: Array<{ contributionDays: Array<{ date: string; contributionCount: number }> }> = [];
  for (const d of calendar) {
    const sunday = new Date(`${d.date}T00:00:00Z`).getUTCDay() === 0;
    if (sunday || out.length === 0) out.push({ contributionDays: [] });
    out.at(-1)!.contributionDays.push({ date: d.date, contributionCount: d.count });
  }
  return out;
}

function q1(s: GithubSnapshot, repos = s.repos, page = { hasNextPage: false, endCursor: null as string | null }) {
  return {
    data: {
      owner: { __typename: "User" },
      user: {
        databaseId: s.githubId, login: s.login, name: s.name, avatarUrl: s.avatarUrl, createdAt: s.createdAt,
        // campos que a API até poderia trazer e que o normalizador precisa descartar
        email: "nao-guardar@example.com", bio: "não guardar", company: "não guardar", location: "não guardar",
        followers: { totalCount: s.followers },
        repositories: { totalCount: s.repoTotalCount, pageInfo: page, nodes: repos.map(repoNode) },
        lastYear: { ...totals(s.lastYear), contributionYears: s.contributionYears, contributionCalendar: { weeks: weeks(s.lastYear.calendar) } },
        currentYear: totals(s.currentYear),
      },
      rateLimit,
    },
  };
}

save("exemplo-dev.q1.json", q1(exemploDevSnapshot));
save("exemplo-dev.q2.json", {
  data: { user: Object.fromEntries(Object.entries(exemploDevHistory.years).map(([y, t]) => [`y${y}`, totals(t)])), rateLimit },
});

const notFound = (login: string) => [{ type: "NOT_FOUND", path: ["user"], message: `Could not resolve to a User with the login of '${login}'.` }];
save("org.q1.json", { data: { owner: { __typename: "Organization" }, user: null, rateLimit }, errors: notFound("uma-org") });
save("not-found.q1.json", { data: { owner: null, user: null, rateLimit }, errors: notFound("ninguem-aqui") });

const zero = { commits: 0, prs: 0, reviews: 0, issues: 0, reposCreated: 0 };
const empty: GithubSnapshot = {
  ...exemploDevSnapshot, githubId: 7, login: "conta-nova", name: null, createdAt: "2026-11-20T00:00:00Z", followers: 0, repoTotalCount: 0,
  repos: [], lastYear: { ...zero, calendar: exemploDevSnapshot.lastYear.calendar.map((d) => ({ ...d, count: 0 })) }, currentYear: zero, contributionYears: [],
};
save("empty.q1.json", q1(empty));

const many = (from: number) => Array.from({ length: 100 }, (_, i) => ({
  name: `repo-${from + i}`, stars: 1000 - from - i, isArchived: false, createdAt: "2020-01-01T00:00:00Z", pushedAt: "2026-01-01T00:00:00Z",
  primaryLanguage: "Go", languages: [{ name: "Go", color: "#00ADD8", bytes: 100 }],
}));
const big = { ...exemploDevSnapshot, login: "muitos-repos", repoTotalCount: 340 };
save("many-repos.page1.json", q1(big, many(0), { hasNextPage: true, endCursor: "c100" }));
const page = (from: number, cursor: string) => ({
  data: { user: { repositories: { totalCount: 340, pageInfo: { hasNextPage: true, endCursor: cursor }, nodes: many(from).map(repoNode) } }, rateLimit },
});
save("many-repos.page2.json", page(100, "c200"));
save("many-repos.page3.json", page(200, "c300"));

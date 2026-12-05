// @exemplo-dev, o perfil fictício do exemplo trabalhado de §4.2.
// S=120, AD365=140, A90=180, C365=620, PR365=45, REV365=30, ISS365=12, F=85, L=6.
import type { GithubSnapshot, HistorySnapshot } from "@/lib/types";
import { activityCalendar, makeRepo } from "../../helpers/snapshot";

const l = (name: string, color: string | null, bytes: number) => ({ name, color, bytes });

export const exemploDevSnapshot: GithubSnapshot = {
  schemaVersion: 1,
  fetchedAt: "2026-12-05T12:00:00.000Z",
  githubId: 4242,
  login: "exemplo-dev",
  name: "Exemplo Dev",
  avatarUrl: "https://avatars.githubusercontent.com/u/4242?v=4",
  createdAt: "2018-03-10T00:00:00Z",
  followers: 85,
  repoTotalCount: 7,
  partialData: false,
  repos: [
    makeRepo({ name: "ferrugem", stars: 70, createdAt: "2019-02-01T00:00:00Z", primaryLanguage: "Rust", languages: [l("Rust", "#dea584", 90_000), l("Shell", "#89e051", 2_000)] }),
    makeRepo({ name: "parafuso", stars: 30, createdAt: "2020-05-01T00:00:00Z", primaryLanguage: "Rust", languages: [l("Rust", "#dea584", 40_000)] }),
    makeRepo({ name: "gopher-cli", stars: 10, createdAt: "2021-01-15T00:00:00Z", primaryLanguage: "Go", languages: [l("Go", "#00ADD8", 50_000)] }),
    makeRepo({ name: "proxy", stars: 5, createdAt: "2022-07-01T00:00:00Z", primaryLanguage: "Go", languages: [l("Go", "#00ADD8", 20_000)] }),
    makeRepo({ name: "dotfiles", stars: 3, createdAt: "2018-04-01T00:00:00Z", primaryLanguage: "Shell", isArchived: true, languages: [l("Shell", "#89e051", 8_000)] }),
    makeRepo({ name: "notas", stars: 2, createdAt: "2023-03-01T00:00:00Z", primaryLanguage: "Python", languages: [l("Python", "#3572A5", 12_000)] }),
    makeRepo({ name: "site", stars: 0, createdAt: "2024-09-01T00:00:00Z", primaryLanguage: "TypeScript", languages: [l("TypeScript", "#3178c6", 6_000), l("Dockerfile", "#384d54", 2_000)] }),
  ],
  lastYear: { commits: 620, prs: 45, reviews: 30, issues: 12, reposCreated: 1, calendar: activityCalendar("2026-12-05", 140, 180) },
  currentYear: { commits: 580, prs: 40, reviews: 28, issues: 11, reposCreated: 1 },
  contributionYears: [2026, 2025, 2024],
};

export const exemploDevHistory: HistorySnapshot = {
  fetchedAt: "2026-12-05T12:00:00.000Z",
  years: {
    2024: { commits: 400, prs: 20, reviews: 10, issues: 5, reposCreated: 2 },
    2025: { commits: 500, prs: 30, reviews: 20, issues: 8, reposCreated: 1 },
  },
};

export const NOW = new Date("2026-12-05T12:00:00Z");

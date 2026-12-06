export type ElementType =
  | "metal" | "corporativo" | "mobile" | "web" | "script" | "dados" | "lambda" | "neutro";

export type StatKey =
  | "poder" | "constancia" | "velocidade" | "sinergia" | "versatilidade" | "carisma";

export const STAT_ORDER: readonly StatKey[] = [
  "poder", "constancia", "velocidade", "sinergia", "versatilidade", "carisma",
];

export type Stage = "bit" | "byte" | "kilobyte" | "megabyte" | "gigabyte" | "terabyte";

export interface ContributionTotals {
  commits: number;
  prs: number;
  reviews: number;
  issues: number;
  reposCreated: number;
}

export interface SnapshotRepo {
  name: string;
  stars: number;
  isArchived: boolean;
  createdAt: string;
  pushedAt: string;
  primaryLanguage: string | null;
  languages: Array<{ name: string; color: string | null; bytes: number }>;
}

export interface GithubSnapshot {
  schemaVersion: 1;
  fetchedAt: string;
  githubId: number;
  login: string;
  name: string | null;
  avatarUrl: string;
  createdAt: string;
  followers: number;
  repoTotalCount: number;
  partialData: boolean;
  repos: SnapshotRepo[];
  lastYear: ContributionTotals & { calendar: Array<{ date: string; count: number }> };
  currentYear: ContributionTotals;
  contributionYears: number[];
}

export interface HistorySnapshot {
  fetchedAt: string;
  years: Record<number, ContributionTotals>;
}

export type Level = 1 | 2 | 3 | 4 | 5 | 6;

export interface CodexEntry {
  id: number | null;
  name: string;
  color: string | null;
  type: ElementType;
  level: Level;
  repos: number;
  stars: number;
  bytes: number;
  firstSeen: string;
}

export type Badge = { id: string };

export type Stats = Record<StatKey, number>;

export type RarityTier = "comum" | "rara" | "lendaria";

export interface CardModel {
  rulesVersion: string;
  login: string;
  name: string | null;
  avatarUrl: string;
  serial: string;
  type: ElementType;
  stats: Stats;
  ovr: number;
  rarity: { tier: RarityTier; score: number };
  evolution: { xp: number; stage: Stage; nextStageXp: number | null };
  codex: CodexEntry[];
  badges: Badge[];
  flags: { emptyProfile: boolean; partialData: boolean; stale: boolean };
  raw: Record<string, number>;
}

export interface BattleRound {
  stat: StatKey;
  a: number;
  b: number;
  aEff: number;
  bEff: number;
  winner: "a" | "b" | "empate";
  narration: string;
}

export interface BattleResult {
  rulesVersion: string;
  a: string;
  b: string;
  typeAdvantage: "a" | "b" | null;
  rounds: BattleRound[];
  score: { a: number; b: number };
  winner: "a" | "b" | "empate";
  decidedBy: "rodadas" | "soma" | "xp" | "empate-tecnico";
  verdict: string;
}

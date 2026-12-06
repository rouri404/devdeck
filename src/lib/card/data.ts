import { cacheLife, cacheTag } from "next/cache";
import { tags } from "@/lib/cache/tags";
import { cardArchive } from "@/lib/card/archive";
import { createGithubClient } from "@/lib/github/client";
import { cacheClassOf, loadHistory, loadSnapshot, type SnapshotResult } from "@/lib/card/service";
import { buildCard } from "@/lib/rules/card";
import { sharedHistory, sharedSnapshot } from "@/lib/card/shared-cache";
import { kv } from "@/lib/store/kv";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import type { LoadErrorCode } from "@/lib/card/service";
import type { CardModel, GithubSnapshot, HistorySnapshot } from "@/lib/types";

const HOUR = 3600;
const DAY = 24 * HOUR;

function client() {
  const token = process.env.GITHUB_TOKEN;
  return token ? createGithubClient({ token }) : null;
}

export async function getSnapshot(login: string): Promise<SnapshotResult> {
  "use cache: remote";
  cacheTag(tags.card(login));
  const result = await sharedSnapshot(kv(), login, new Date(), () => loadSnapshot(client(), login, new Date()), { archive: cardArchive() });
  const kind = cacheClassOf(result);
  if (kind === "snapshot") cacheLife({ stale: 300, revalidate: 6 * HOUR, expire: 7 * DAY });
  else if (kind === "negative") cacheLife({ stale: 300, revalidate: HOUR, expire: HOUR });
  else cacheLife({ stale: 0, revalidate: 1, expire: 60 });
  return result;
}

export async function getHistory(login: string, years: number[]): Promise<HistorySnapshot | null> {
  "use cache: remote";
  cacheTag(tags.card(login));
  const history = await sharedHistory(kv(), login, years, () => loadHistory(client(), login, years, new Date()), cardArchive());
  if (history) cacheLife({ stale: 300, revalidate: 30 * DAY, expire: 30 * DAY });
  else cacheLife({ stale: 0, revalidate: 1, expire: 60 });
  return history;
}

export type CardResult =
  | { ok: true; login: string; card: CardModel; snapshot: GithubSnapshot; history: HistorySnapshot | null; historyMissing: boolean }
  | { ok: false; login: string; code: LoadErrorCode; resetAt?: string };

export async function loadCard(raw: string): Promise<CardResult> {
  const login = normalizeLogin(raw);
  if (!isValidLogin(login)) return { ok: false, login, code: "INVALID_LOGIN" };
  const r = await getSnapshot(login);
  if (!r.ok) return { ok: false, login, code: r.code, resetAt: r.resetAt };
  const history = await getHistory(login, r.snapshot.contributionYears);
  return {
    ok: true,
    login,
    card: buildCard(r.snapshot, history, new Date(r.snapshot.fetchedAt)),
    snapshot: r.snapshot,
    history,
    historyMissing: history === null && r.snapshot.contributionYears.some((y) => y < new Date(r.snapshot.fetchedAt).getUTCFullYear()),
  };
}

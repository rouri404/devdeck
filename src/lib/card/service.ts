import type { GithubClient } from "@/lib/github/client";
import { GithubError, type GithubErrorCode } from "@/lib/github/errors";
import type { GithubSnapshot, HistorySnapshot } from "@/lib/types";

export type LoadErrorCode = GithubErrorCode | "NO_TOKEN";

export type SnapshotResult =
  | { ok: true; snapshot: GithubSnapshot }
  | { ok: false; code: LoadErrorCode; resetAt?: string };

export async function loadSnapshot(client: GithubClient | null, login: string, now: Date): Promise<SnapshotResult> {
  if (!client) return { ok: false, code: "NO_TOKEN" };
  try {
    return { ok: true, snapshot: await client.fetchSnapshot(login, now) };
  } catch (e) {
    if (e instanceof GithubError) return e.resetAt ? { ok: false, code: e.code, resetAt: e.resetAt } : { ok: false, code: e.code };
    return { ok: false, code: "UPSTREAM" };
  }
}

export async function loadHistory(client: GithubClient | null, login: string, years: number[], now: Date): Promise<HistorySnapshot | null> {
  if (!client) return null;
  try {
    return await client.fetchHistory(login, years, now);
  } catch {
    return null;
  }
}

export function cacheClassOf(r: SnapshotResult): "snapshot" | "negative" | "transient" {
  if (r.ok) return "snapshot";
  return r.code === "USER_NOT_FOUND" || r.code === "ORG_NOT_SUPPORTED" ? "negative" : "transient";
}

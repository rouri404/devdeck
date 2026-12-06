import type { Kv } from "@/lib/store/kv";
import type { CardArchive } from "@/lib/card/archive";
import type { SnapshotResult } from "@/lib/card/service";
import type { HistorySnapshot } from "@/lib/types";

const HOUR = 3600;
const FRESH_MS = 6 * HOUR * 1000;
const SNAPSHOT_TTL = 7 * 24 * HOUR;
const NEGATIVE_TTL = HOUR;
const HISTORY_TTL = 30 * 24 * HOUR;

const yearsKey = (years: number[]) => [...years].sort().join(",");

const key = {
  snap: (login: string) => `snap:${login.toLowerCase()}`,
  neg: (login: string) => `neg:${login.toLowerCase()}`,
  hist: (login: string, years: number[]) => `hist:${login.toLowerCase()}:${yearsKey(years)}`,
};

async function safe<T>(run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch {
    return null;
  }
}

const LOCK_TTL = 30;
const WAIT_STEP_MS = 250;
const WAIT_STEPS = 20;

type Options = { sleep?: (ms: number) => Promise<void>; archive?: CardArchive };
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const inflight = new WeakMap<Kv, Map<string, Promise<SnapshotResult>>>();

export function sharedSnapshot(store: Kv, login: string, now: Date, fetch: () => Promise<SnapshotResult>, opts: Options = {}): Promise<SnapshotResult> {
  const id = login.toLowerCase();
  const running = inflight.get(store) ?? new Map<string, Promise<SnapshotResult>>();
  inflight.set(store, running);
  const pending = running.get(id);
  if (pending) return pending;
  const p = resolveSnapshot(store, id, now, fetch, opts.sleep ?? defaultSleep, opts.archive).finally(() => running.delete(id));
  running.set(id, p);
  return p;
}

type Kept = Extract<SnapshotResult, { ok: true }>;

async function readCached(store: Kv, login: string, now: Date): Promise<{ hit: SnapshotResult | null; kept: Kept | null }> {
  const [raw, neg] = await Promise.all([safe(() => store.get(key.snap(login))), safe(() => store.get(key.neg(login)))]);
  if (neg) return { hit: JSON.parse(neg) as SnapshotResult, kept: null };
  const kept = raw ? (JSON.parse(raw) as Kept) : null;
  if (kept && now.getTime() - Date.parse(kept.snapshot.fetchedAt) < FRESH_MS) return { hit: kept, kept };
  return { hit: null, kept };
}

async function resolveSnapshot(
  store: Kv,
  login: string,
  now: Date,
  fetch: () => Promise<SnapshotResult>,
  sleep: (ms: number) => Promise<void>,
  archive?: CardArchive,
): Promise<SnapshotResult> {
  const first = await readCached(store, login, now);
  if (first.hit) return first.hit;
  let kept = first.kept;

  const lock = `lock:${login}`;
  const got = await safe(() => store.setnx(lock, "1", LOCK_TTL));
  if (got === false) {
    for (let i = 0; i < WAIT_STEPS; i++) {
      await sleep(WAIT_STEP_MS);
      const again = await readCached(store, login, now);
      if (again.hit) return again.hit;
      kept = again.kept ?? kept;
    }
  }

  try {
    const archived = archive ? await safe(() => archive.snapshot(login)) : null;
    if (archived && now.getTime() - Date.parse(archived.snapshot.fetchedAt) < FRESH_MS) {
      await safe(() => store.set(key.snap(login), JSON.stringify(archived), SNAPSHOT_TTL));
      return archived;
    }
    if (archived && (!kept || archived.snapshot.fetchedAt > kept.snapshot.fetchedAt)) kept = archived;

    const fresh = await fetch();
    if (fresh.ok) {
      await Promise.all([
        safe(() => store.set(key.snap(login), JSON.stringify(fresh), SNAPSHOT_TTL)),
        archive ? safe(() => archive.putSnapshot(login, fresh)) : null,
      ]);
      return fresh;
    }
    if (fresh.code === "USER_NOT_FOUND" || fresh.code === "ORG_NOT_SUPPORTED") {
      await safe(() => store.set(key.neg(login), JSON.stringify(fresh), NEGATIVE_TTL));
      return fresh;
    }
    return kept ?? fresh;
  } finally {
    if (got) await safe(() => store.del(lock));
  }
}

export async function sharedHistory(
  store: Kv,
  login: string,
  years: number[],
  fetch: () => Promise<HistorySnapshot | null>,
  archive?: CardArchive,
): Promise<HistorySnapshot | null> {
  const raw = await safe(() => store.get(key.hist(login, years)));
  if (raw) return JSON.parse(raw) as HistorySnapshot;
  const id = login.toLowerCase(), ys = yearsKey(years);
  const archived = archive ? await safe(() => archive.history(id, ys)) : null;
  const h = archived ?? (await fetch());
  if (!h) return null;
  await Promise.all([
    safe(() => store.set(key.hist(login, years), JSON.stringify(h), HISTORY_TTL)),
    archive && !archived ? safe(() => archive.putHistory(id, ys, h)) : null,
  ]);
  return h;
}

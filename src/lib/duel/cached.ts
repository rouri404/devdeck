import { cacheLife, cacheTag } from "next/cache";
import { tags } from "@/lib/cache/tags";
import { duelDeps } from "@/lib/duel/deps";
import { getDuel, getRecord, listDuels, type Duel } from "@/lib/duel/service";

const KEEP = { stale: 60, revalidate: 24 * 3600, expire: 7 * 24 * 3600 };
const EPOCH = new Date(0);

async function duelsRaw(login: string): Promise<Duel[]> {
  "use cache: remote";
  cacheTag(tags.duels(login));
  cacheLife(KEEP);
  return listDuels(duelDeps(), login, EPOCH);
}

async function recordRaw(login: string) {
  "use cache: remote";
  cacheTag(tags.duels(login));
  cacheLife(KEEP);
  return getRecord(duelDeps(), login);
}

async function duelRaw(id: string): Promise<Duel | null> {
  "use cache: remote";
  cacheTag(tags.duel(id));
  cacheLife(KEEP);
  return getDuel(duelDeps(), id, EPOCH);
}

const expire = (d: Duel, now: Date): Duel =>
  d.status === "pendente" && new Date(d.expiresAt) <= now ? { ...d, status: "expirado" } : d;

export async function cachedDuels(login: string, now: Date): Promise<Duel[]> {
  return (await duelsRaw(login.toLowerCase())).map((d) => expire(d, now));
}

export const cachedRecord = (login: string) => recordRaw(login.toLowerCase());

export async function cachedDuel(id: string, now: Date): Promise<Duel | null> {
  const d = await duelRaw(id);
  return d && expire(d, now);
}

export async function cachedWaiting(login: string, now: Date): Promise<number> {
  const l = login.toLowerCase();
  return (await cachedDuels(l, now)).filter((d) => d.mode === "desafio" && d.status === "pendente" && d.opponent.login.toLowerCase() === l).length;
}

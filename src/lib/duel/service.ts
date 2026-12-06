import { randomBytes } from "node:crypto";
import type { Kv } from "@/lib/store/kv";
import type { CardModel } from "@/lib/types";
import { botHand, duel, fighterOf, isHand, type DuelResult, type Hand } from "@/lib/rules/duel";

export type DuelMode = "desafio" | "treino";
export type DuelStatus = "pendente" | "concluido" | "expirado";

export interface Duel {
  id: string;
  mode: DuelMode;
  status: DuelStatus;
  createdAt: string;
  expiresAt: string;
  finishedAt?: string;
  challenger: { card: CardModel; hand: Hand };
  opponent: { login: string; card?: CardModel; hand?: Hand };
  result?: DuelResult;
}

export type DuelError = "HAND" | "SELF" | "QUOTA" | "NOT_FOUND" | "NOT_PENDING" | "EXPIRED" | "NOT_OPPONENT" | "BUSY";
export type DuelOutcome = { ok: true; duel: Duel } | { ok: false; error: DuelError };

export const DAILY_QUOTA = 20;
const PENDING_DAYS = 7;
const KEEP_DAYS = 30;
const LIST_SIZE = 30;
const DAY = 86_400;

const key = {
  duel: (id: string) => `duel:${id}`,
  list: (login: string) => `duels:${login.toLowerCase()}`,
  record: (login: string) => `record:${login.toLowerCase()}`,
  quota: (login: string, now: Date) => `quota:${login.toLowerCase()}:${now.toISOString().slice(0, 10)}`,
  lock: (id: string) => `lock:duel:${id}`,
};

export const newDuelId = () => randomBytes(8).toString("base64url");
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

async function save(store: Kv, d: Duel) {
  await store.set(key.duel(d.id), JSON.stringify(d), KEEP_DAYS * DAY);
}

async function countResult(store: Kv, d: Duel) {
  if (d.mode !== "desafio" || !d.result || !d.opponent.card) return;
  const { winner } = d.result;
  const a = d.challenger.card.login, b = d.opponent.card.login;
  if (winner === "empate") {
    await store.hincrby(key.record(a), "e", 1);
    await store.hincrby(key.record(b), "e", 1);
  } else {
    await store.hincrby(key.record(winner === "a" ? a : b), "v", 1);
    await store.hincrby(key.record(winner === "a" ? b : a), "d", 1);
  }
}

export async function createDuel(
  store: Kv,
  input: { challenger: CardModel; hand: unknown; mode: DuelMode; opponentLogin: string; opponent?: CardModel; now: Date; id?: string },
): Promise<DuelOutcome> {
  const { challenger, hand, mode, now } = input;
  if (!isHand(hand)) return { ok: false, error: "HAND" };
  if (same(challenger.login, input.opponentLogin)) return { ok: false, error: "SELF" };
  if ((await store.incr(key.quota(challenger.login, now), DAY)) > DAILY_QUOTA) return { ok: false, error: "QUOTA" };

  const id = input.id ?? newDuelId();
  const d: Duel = {
    id,
    mode,
    status: "pendente",
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + PENDING_DAYS * DAY * 1000).toISOString(),
    challenger: { card: challenger, hand },
    opponent: { login: input.opponent?.login ?? input.opponentLogin },
  };
  if (mode === "treino") {
    if (!input.opponent) return { ok: false, error: "NOT_FOUND" };
    const opp = input.opponent;
    const oppHand = botHand(fighterOf(opp), id);
    d.opponent = { login: opp.login, card: opp, hand: oppHand };
    d.result = duel(fighterOf(challenger), hand, fighterOf(opp), oppHand);
    d.status = "concluido";
    d.finishedAt = d.createdAt;
  }
  await save(store, d);
  await store.lpush(key.list(challenger.login), id, LIST_SIZE);
  if (mode === "desafio") await store.lpush(key.list(d.opponent.login), id, LIST_SIZE);
  return { ok: true, duel: d };
}

const ID_RE = /^[A-Za-z0-9_-]{6,24}$/;

export async function duelExists(store: Kv, id: string): Promise<boolean> {
  return ID_RE.test(id) && (await store.get(key.duel(id))) !== null;
}

export async function getDuel(store: Kv, id: string, now: Date): Promise<Duel | null> {
  if (!ID_RE.test(id)) return null;
  const raw = await store.get(key.duel(id));
  if (!raw) return null;
  const d = JSON.parse(raw) as Duel;
  if (d.status === "pendente" && new Date(d.expiresAt) <= now) d.status = "expirado";
  return d;
}

export async function acceptDuel(
  store: Kv,
  input: { id: string; viewer: string; card: CardModel; hand: unknown; now: Date },
): Promise<DuelOutcome> {
  if (!isHand(input.hand)) return { ok: false, error: "HAND" };
  const d = await getDuel(store, input.id, input.now);
  if (!d) return { ok: false, error: "NOT_FOUND" };
  if (d.status === "expirado") return { ok: false, error: "EXPIRED" };
  if (d.status !== "pendente") return { ok: false, error: "NOT_PENDING" };
  if (!same(d.opponent.login, input.viewer) || !same(input.card.login, input.viewer)) return { ok: false, error: "NOT_OPPONENT" };
  if ((await store.incr(key.lock(d.id), 60)) > 1) return { ok: false, error: "BUSY" };

  d.opponent = { login: input.card.login, card: input.card, hand: input.hand };
  d.result = duel(fighterOf(d.challenger.card), d.challenger.hand, fighterOf(input.card), input.hand);
  d.status = "concluido";
  d.finishedAt = input.now.toISOString();
  await save(store, d);
  await countResult(store, d);
  return { ok: true, duel: d };
}

export async function listDuels(store: Kv, login: string, now: Date, count = LIST_SIZE): Promise<Duel[]> {
  const ids = await store.lrange(key.list(login), count);
  const all = await Promise.all([...new Set(ids)].map((id) => getDuel(store, id, now)));
  return all.filter((d): d is Duel => d !== null);
}

export async function getRecord(store: Kv, login: string): Promise<{ v: number; d: number; e: number }> {
  const h = await store.hgetall(key.record(login));
  return { v: Number(h.v ?? 0), d: Number(h.d ?? 0), e: Number(h.e ?? 0) };
}

export async function waitingFor(store: Kv, login: string, now: Date): Promise<number> {
  const duels = await listDuels(store, login, now);
  return duels.filter((d) => d.status === "pendente" && same(d.opponent.login, login)).length;
}

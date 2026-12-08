import type { MatchRepo } from "@/lib/match/repo";
import { randomBytes } from "node:crypto";
import type { Kv } from "@/lib/store/kv";
import type { DuelRepo } from "@/lib/duel/repo";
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

export type DuelError = "HAND" | "SELF" | "QUOTA" | "NOT_FOUND" | "NOT_PENDING" | "EXPIRED" | "NOT_OPPONENT";
export type DuelOutcome = { ok: true; duel: Duel } | { ok: false; error: DuelError };
export type DuelDeps = { repo: DuelRepo; kv: Kv; matches?: MatchRepo };

export const DAILY_QUOTA = 20;
const PENDING_DAYS = 7;
const LIST_SIZE = 30;
const DAY = 86_400;
const EXISTS_TTL = 30 * DAY;
const MISSING_TTL = 60;

export const quotaKey = (login: string, now: Date) => `quota:${login.toLowerCase()}:${now.toISOString().slice(0, 10)}`;

const key = {
  quota: quotaKey,
  exists: (id: string) => `duel-exists:${id}`,
};

export const newDuelId = () => randomBytes(8).toString("base64url");
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const ID_RE = /^[A-Za-z0-9_-]{6,24}$/;

async function quiet<T>(run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch {
    return null;
  }
}

export async function createDuel(
  deps: DuelDeps,
  input: { challenger: CardModel; hand: unknown; mode: DuelMode; opponentLogin: string; opponent?: CardModel; now: Date; id?: string },
): Promise<DuelOutcome> {
  const { challenger, hand, mode, now } = input;
  if (!isHand(hand)) return { ok: false, error: "HAND" };
  if (same(challenger.login, input.opponentLogin)) return { ok: false, error: "SELF" };
  if (((await quiet(() => deps.kv.incr(key.quota(challenger.login, now), DAY))) ?? 0) > DAILY_QUOTA) return { ok: false, error: "QUOTA" };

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
  await deps.repo.insert(d);
  await quiet(() => deps.kv.set(key.exists(id), "1", EXISTS_TTL));
  return { ok: true, duel: d };
}

export async function duelExists(deps: DuelDeps, id: string): Promise<boolean> {
  if (!ID_RE.test(id)) return false;
  const cached = await quiet(() => deps.kv.get(key.exists(id)));
  if (cached !== null) return cached === "1";
  const found = (await deps.repo.get(id)) !== null;
  await quiet(() => deps.kv.set(key.exists(id), found ? "1" : "0", found ? EXISTS_TTL : MISSING_TTL));
  return found;
}

const withStatus = (d: Duel, now: Date): Duel =>
  d.status === "pendente" && new Date(d.expiresAt) <= now ? { ...d, status: "expirado" } : d;

export async function getDuel(deps: DuelDeps, id: string, now: Date): Promise<Duel | null> {
  if (!ID_RE.test(id)) return null;
  const d = await deps.repo.get(id);
  return d ? withStatus(d, now) : null;
}

export async function acceptDuel(
  deps: DuelDeps,
  input: { id: string; viewer: string; card: CardModel; hand: unknown; now: Date },
): Promise<DuelOutcome> {
  if (!isHand(input.hand)) return { ok: false, error: "HAND" };
  const d = await getDuel(deps, input.id, input.now);
  if (!d) return { ok: false, error: "NOT_FOUND" };
  if (d.status === "expirado") return { ok: false, error: "EXPIRED" };
  if (d.status !== "pendente") return { ok: false, error: "NOT_PENDING" };
  if (!same(d.opponent.login, input.viewer) || !same(input.card.login, input.viewer)) return { ok: false, error: "NOT_OPPONENT" };

  const done: Duel = {
    ...d,
    status: "concluido",
    finishedAt: input.now.toISOString(),
    opponent: { login: input.card.login, card: input.card, hand: input.hand },
    result: duel(fighterOf(d.challenger.card), d.challenger.hand, fighterOf(input.card), input.hand),
  };
  if (!(await deps.repo.finish(done, input.now))) {
    const now = await getDuel(deps, input.id, input.now);
    return { ok: false, error: now?.status === "expirado" ? "EXPIRED" : "NOT_PENDING" };
  }
  return { ok: true, duel: done };
}

export async function listDuels(deps: DuelDeps, login: string, now: Date, count = LIST_SIZE): Promise<Duel[]> {
  return (await deps.repo.listFor(login, count)).map((d) => withStatus(d, now));
}

export async function getRecord(deps: DuelDeps, login: string) {
  const [d, m] = await Promise.all([deps.repo.record(login), deps.matches?.record(login) ?? { v: 0, d: 0, e: 0 }]);
  return { v: d.v + m.v, d: d.d + m.d, e: d.e + m.e };
}
export const waitingFor = (deps: DuelDeps, login: string, now: Date) => deps.repo.waiting(login, now);

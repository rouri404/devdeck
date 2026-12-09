import { randomBytes } from "node:crypto";
import type { Kv } from "@/lib/store/kv";
import type { CardModel } from "@/lib/types";
import { DAILY_QUOTA, quotaKey } from "@/lib/duel/service";
import { TABLE_MS, join, markReady, openTable, ping, play, rematch, startTraining, tick, viewFor, type MatchState, type MatchView } from "./engine";
import type { MatchRepo } from "./repo";
import { CODE_CHARS, normalizeCode } from "./code";

export { CODE_RE, normalizeCode } from "./code";

export interface Notifier {
  changed(id: string, version: number): Promise<void>;
}
export const silentNotifier: Notifier = { changed: async () => {} };

export type MatchDeps = { kv: Kv; repo: MatchRepo; notifier: Notifier; now: () => number };
export type MatchError =
  | "QUOTA" | "NOT_FOUND" | "FECHADA" | "PROPRIA" | "CHEIA" | "FORA" | "NAO_E_JOGADOR" | "CARTA" | "JA_JOGOU" | "ATRASADA" | "OCUPADO";
export type MatchOutcome = { ok: true; view: MatchView } | { ok: false; error: MatchError };

const TTL = 3600;
const DAY = 86_400;
const LOCK_TTL = 5;
const ID_RE = /^[A-Za-z0-9_-]{6,24}$/;
const key = { state: (id: string) => `match:${id}`, lock: (id: string) => `match-lock:${id}`, code: (c: string) => `match-code:${c}` };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const newMatchId = () => randomBytes(8).toString("base64url");

async function load(kv: Kv, id: string): Promise<MatchState | null> {
  if (!ID_RE.test(id)) return null;
  const raw = await kv.get(key.state(id));
  return raw ? (JSON.parse(raw) as MatchState) : null;
}

async function save(d: MatchDeps, before: MatchState | null, after: MatchState): Promise<void> {
  if (before && JSON.stringify(before) === JSON.stringify(after)) return;
  await d.kv.set(key.state(after.id), JSON.stringify(after), TTL);
}

async function locked<T>(d: MatchDeps, id: string, run: () => Promise<T>): Promise<T | "OCUPADO"> {
  const token = randomBytes(6).toString("hex");
  for (let i = 0; i < 10; i++) {
    if (await d.kv.setnx(key.lock(id), token, LOCK_TTL)) {
      try {
        return await run();
      } finally {
        await d.kv.delIf(key.lock(id), token);
      }
    }
    await sleep(50);
  }
  return "OCUPADO";
}

async function notify(d: MatchDeps, before: MatchState | null, after: MatchState): Promise<void> {
  if (after.version === before?.version) return;
  try {
    await d.notifier.changed(after.id, after.version);
  } catch (e) {
    console.error("aviso da luta falhou", e);
  }
}

async function record(d: MatchDeps, s: MatchState): Promise<void> {
  if (s.status !== "fim" || s.recorded) return;
  try {
    await d.repo.insert(s, d.now());
  } catch (e) {
    console.error("gravar luta falhou", e);
    return;
  }
  await locked(d, s.id, async () => {
    const cur = await load(d.kv, s.id);
    if (cur?.status === "fim" && !cur.recorded) await d.kv.set(key.state(s.id), JSON.stringify({ ...cur, recorded: true }), TTL);
  });
}

async function mutate(
  d: MatchDeps, id: string, login: string | null, step: (s: MatchState, now: number) => MatchState | MatchError,
): Promise<MatchOutcome> {
  const r = await locked(d, id, async () => {
    const s = await load(d.kv, id);
    if (!s) return { ok: false as const, error: "NOT_FOUND" as const };
    const next = step(s, d.now());
    if (typeof next === "string") return { ok: false as const, error: next };
    await save(d, s, next);
    return { ok: true as const, before: s, next };
  });
  if (r === "OCUPADO") return { ok: false, error: "OCUPADO" };
  if (!r.ok) return r;
  await notify(d, r.before, r.next);
  await record(d, r.next);
  return { ok: true, view: viewFor(r.next, login) };
}

async function spend(d: MatchDeps, login: string): Promise<boolean> {
  try {
    return (await d.kv.incr(quotaKey(login, new Date(d.now())), DAY)) <= DAILY_QUOTA;
  } catch {
    return true;
  }
}

async function reserveCode(d: MatchDeps, id: string): Promise<string | undefined> {
  for (let i = 0; i < 8; i++) {
    const c = Array.from(randomBytes(6), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
    if (await d.kv.setnx(key.code(c), id, TABLE_MS / 1000)) return c;
  }
}

export async function findByCode(d: MatchDeps, raw: string): Promise<string | null> {
  const c = normalizeCode(raw);
  const id = c ? await d.kv.get(key.code(c)) : null;
  const s = id ? await load(d.kv, id) : null;
  const status = s && tick(s, d.now()).status;
  return s && (status === "aberta" || status === "contagem" || status === "jogando") ? s.id : null;
}

async function create(d: MatchDeps, login: string, s: MatchState, withCode = false): Promise<MatchOutcome> {
  if (!(await spend(d, login))) return { ok: false, error: "QUOTA" };
  if (withCode) s = { ...s, code: await reserveCode(d, s.id) };
  await save(d, null, s);
  await notify(d, null, s);
  return { ok: true, view: viewFor(s, login) };
}

export const createTable = (d: MatchDeps, host: CardModel) => create(d, host.login, openTable(newMatchId(), host, d.now()), true);
export const createTraining = (d: MatchDeps, player: CardModel, bot: CardModel) =>
  create(d, player.login, startTraining(newMatchId(), player, bot, d.now()));
export async function joinMatch(d: MatchDeps, id: string, guest: CardModel): Promise<MatchOutcome> {
  const r = await mutate(d, id, guest.login, (s, now) => join(s, guest, now));
  const code = r.ok ? (await load(d.kv, id))?.code : null;
  if (code) await d.kv.set(key.code(code), id, TTL);
  return r;
}
export const playCard = (d: MatchDeps, id: string, login: string, cardId: string, round?: number) =>
  mutate(d, id, login, (s, now) => play(s, login, cardId, now, round));
export const pingMatch = (d: MatchDeps, id: string, login: string) => mutate(d, id, login, (s, now) => ping(s, login, now));
export const rematchMatch = (d: MatchDeps, id: string, login: string) => mutate(d, id, login, (s, now) => rematch(s, login, now));
export const readyMatch = (d: MatchDeps, id: string, login: string) => mutate(d, id, login, (s, now) => markReady(s, login, now));

export async function readMatch(d: MatchDeps, id: string, login: string | null): Promise<MatchOutcome> {
  const s = await load(d.kv, id);
  if (!s) return { ok: false, error: "NOT_FOUND" };
  const t = tick(s, d.now());
  if (t.version === s.version) {
    await record(d, s);
    return { ok: true, view: viewFor(s, login) };
  }
  return mutate(d, id, login, (cur, now) => tick(cur, now));
}

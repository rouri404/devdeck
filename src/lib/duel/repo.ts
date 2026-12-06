import type { Pool } from "pg";
import type { Duel } from "@/lib/duel/service";

export type Record3 = { v: number; d: number; e: number };

export interface DuelRepo {
  insert(d: Duel): Promise<void>;
  get(id: string): Promise<Duel | null>;
  finish(d: Duel, now: Date): Promise<boolean>;
  listFor(login: string, limit: number): Promise<Duel[]>;
  record(login: string): Promise<Record3>;
  waiting(login: string, now: Date): Promise<number>;
}

const low = (s: string) => s.toLowerCase();
const isOpp = (d: Duel, l: string) => d.mode === "desafio" && low(d.opponent.login) === l;
const isChal = (d: Duel, l: string) => low(d.challenger.card.login) === l;

export function memoryDuelRepo(): DuelRepo {
  const all = new Map<string, string>();
  const read = () => [...all.values()].map((v) => JSON.parse(v) as Duel);
  return {
    async insert(d) {
      all.set(d.id, JSON.stringify(d));
    },
    async get(id) {
      const v = all.get(id);
      return v ? (JSON.parse(v) as Duel) : null;
    },
    async finish(d, now) {
      const raw = all.get(d.id);
      const cur = raw ? (JSON.parse(raw) as Duel) : null;
      if (!cur || cur.status !== "pendente" || new Date(cur.expiresAt) <= now) return false;
      all.set(d.id, JSON.stringify(d));
      return true;
    },
    async listFor(login, limit) {
      const l = low(login);
      return read()
        .filter((d) => isChal(d, l) || isOpp(d, l))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async record(login) {
      const l = low(login);
      const r = { v: 0, d: 0, e: 0 };
      for (const d of read()) {
        if (d.mode !== "desafio" || d.status !== "concluido" || !d.result || !(isChal(d, l) || isOpp(d, l))) continue;
        const w = d.result.winner;
        if (w === "empate") r.e++;
        else if ((w === "a") === isChal(d, l)) r.v++;
        else r.d++;
      }
      return r;
    },
    async waiting(login, now) {
      const l = low(login);
      return read().filter((d) => isOpp(d, l) && d.status === "pendente" && new Date(d.expiresAt) > now).length;
    },
  };
}

export function pgDuelRepo(pool: Pool): DuelRepo {
  return {
    async insert(d) {
      await pool.query(
        `insert into duels (id, mode, status, challenger, opponent, winner, created_at, expires_at, finished_at, data)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [d.id, d.mode, d.status, low(d.challenger.card.login), low(d.opponent.login), d.result?.winner ?? null, d.createdAt, d.expiresAt, d.finishedAt ?? null, d],
      );
    },
    async get(id) {
      const { rows } = await pool.query<{ data: Duel }>("select data from duels where id = $1", [id]);
      return rows[0]?.data ?? null;
    },
    async finish(d, now) {
      const r = await pool.query(
        `update duels set status = 'concluido', winner = $2, finished_at = $3, data = $4
         where id = $1 and status = 'pendente' and expires_at > $5`,
        [d.id, d.result?.winner ?? null, d.finishedAt ?? now.toISOString(), d, now.toISOString()],
      );
      return r.rowCount === 1;
    },
    async listFor(login, limit) {
      const { rows } = await pool.query<{ data: Duel }>(
        `select data from duels where challenger = $1 or (opponent = $1 and mode = 'desafio')
         order by created_at desc limit $2`,
        [low(login), limit],
      );
      return rows.map((r) => r.data);
    },
    async record(login) {
      const { rows } = await pool.query<{ v: string; d: string; e: string }>(
        `select
           count(*) filter (where (challenger = $1 and winner = 'a') or (opponent = $1 and winner = 'b')) as v,
           count(*) filter (where (challenger = $1 and winner = 'b') or (opponent = $1 and winner = 'a')) as d,
           count(*) filter (where winner = 'empate') as e
         from duels where mode = 'desafio' and status = 'concluido' and (challenger = $1 or opponent = $1)`,
        [low(login)],
      );
      return { v: Number(rows[0].v), d: Number(rows[0].d), e: Number(rows[0].e) };
    },
    async waiting(login, now) {
      const { rows } = await pool.query<{ n: string }>(
        `select count(*) as n from duels
         where opponent = $1 and mode = 'desafio' and status = 'pendente' and expires_at > $2`,
        [low(login), now.toISOString()],
      );
      return Number(rows[0].n);
    },
  };
}

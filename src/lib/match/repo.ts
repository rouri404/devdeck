import type { Pool } from "pg";
import type { MatchMode, MatchState } from "./engine";

export type Record3 = { v: number; d: number; e: number };
export interface MatchSummary {
  id: string;
  mode: MatchMode;
  a: string;
  b: string;
  winner: "a" | "b" | "empate";
  finishedAt: string;
}

export const tableOf = (id: string) => id.split("~")[0];

export interface MatchRepo {
  insert(s: MatchState, finishedAt: number): Promise<void>;
  record(login: string): Promise<Record3>;
  recent(login: string, count: number): Promise<MatchSummary[]>;
}

const low = (s: string) => s.toLowerCase();

function summary(s: MatchState, finishedAt: number): MatchSummary {
  // Cada partida de uma mesa com revanche tem a própria linha.
  return { id: s.game && s.game > 1 ? `${s.id}~${s.game}` : s.id, mode: s.mode, a: low(s.a.login), b: low(s.b!.login), winner: s.winner ?? "empate", finishedAt: new Date(finishedAt).toISOString() };
}

function tally(rows: { a: string; winner: string }[], login: string): Record3 {
  const r = { v: 0, d: 0, e: 0 };
  for (const x of rows) {
    if (x.winner === "empate") r.e++;
    else if ((x.winner === "a") === (x.a === login)) r.v++;
    else r.d++;
  }
  return r;
}

export function memoryMatchRepo(): MatchRepo {
  const rows = new Map<string, MatchSummary>();
  return {
    async insert(s, at) {
      const m = summary(s, at);
      if (!rows.has(m.id)) rows.set(m.id, m);
    },
    async record(login) {
      const l = low(login);
      return tally([...rows.values()].filter((x) => x.mode === "desafio" && (x.a === l || x.b === l)), l);
    },
    async recent(login, count) {
      const l = low(login);
      return [...rows.values()]
        .filter((x) => x.a === l || x.b === l)
        .sort((x, y) => y.finishedAt.localeCompare(x.finishedAt))
        .slice(0, count);
    },
  };
}

export function pgMatchRepo(pool: Pool): MatchRepo {
  return {
    async insert(s, at) {
      const m = summary(s, at);
      await pool.query(
        `insert into matches (id, mode, a, b, winner, ended_by, created_at, finished_at, data)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict (id) do nothing`,
        [m.id, m.mode, m.a, m.b, m.winner, s.endedBy ?? "combo", new Date(s.createdAt), m.finishedAt, { rounds: s.rounds, a: s.a.kept, b: s.b!.kept }],
      );
    },
    async record(login) {
      const l = low(login);
      const { rows } = await pool.query(`select a, winner from matches where mode = 'desafio' and (a = $1 or b = $1)`, [l]);
      return tally(rows, l);
    },
    async recent(login, count) {
      const { rows } = await pool.query(
        `select id, mode, a, b, winner, finished_at from matches where a = $1 or b = $1 order by finished_at desc limit $2`,
        [low(login), count],
      );
      return rows.map((r) => ({ id: r.id, mode: r.mode, a: r.a, b: r.b, winner: r.winner, finishedAt: new Date(r.finished_at).toISOString() }));
    },
  };
}

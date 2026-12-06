import type { Pool } from "pg";
import { db } from "@/lib/store/db";
import type { SnapshotResult } from "@/lib/card/service";
import type { HistorySnapshot } from "@/lib/types";

export type KeptSnapshot = Extract<SnapshotResult, { ok: true }>;

export interface CardArchive {
  snapshot(login: string): Promise<KeptSnapshot | null>;
  putSnapshot(login: string, r: KeptSnapshot): Promise<void>;
  history(login: string, years: string): Promise<HistorySnapshot | null>;
  putHistory(login: string, years: string, h: HistorySnapshot): Promise<void>;
}

const low = (s: string) => s.toLowerCase();

export function memoryCardArchive(): CardArchive {
  const snaps = new Map<string, string>();
  const hists = new Map<string, string>();
  return {
    async snapshot(login) {
      const v = snaps.get(low(login));
      return v ? (JSON.parse(v) as KeptSnapshot) : null;
    },
    async putSnapshot(login, r) {
      snaps.set(low(login), JSON.stringify(r));
    },
    async history(login, years) {
      const v = hists.get(`${low(login)}|${years}`);
      return v ? (JSON.parse(v) as HistorySnapshot) : null;
    },
    async putHistory(login, years, h) {
      hists.set(`${low(login)}|${years}`, JSON.stringify(h));
    },
  };
}

export function pgCardArchive(pool: Pool): CardArchive {
  return {
    async snapshot(login) {
      const { rows } = await pool.query<{ result: KeptSnapshot }>("select result from cards where login = $1", [low(login)]);
      return rows[0]?.result ?? null;
    },
    async putSnapshot(login, r) {
      await pool.query(
        `insert into cards (login, result, fetched_at) values ($1, $2, $3)
         on conflict (login) do update set result = excluded.result, fetched_at = excluded.fetched_at, updated_at = now()
         where cards.fetched_at <= excluded.fetched_at`,
        [low(login), r, r.snapshot.fetchedAt],
      );
    },
    async history(login, years) {
      const { rows } = await pool.query<{ history: HistorySnapshot }>("select history from card_histories where login = $1 and years = $2", [low(login), years]);
      return rows[0]?.history ?? null;
    },
    async putHistory(login, years, h) {
      await pool.query(
        `insert into card_histories (login, years, history) values ($1, $2, $3)
         on conflict (login, years) do update set history = excluded.history, updated_at = now()`,
        [low(login), years, h],
      );
    },
  };
}

export function cardArchive(): CardArchive | undefined {
  const pool = db();
  return pool ? pgCardArchive(pool) : undefined;
}

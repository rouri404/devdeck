import type { Pool } from "pg";
import type { ElementType } from "@/lib/types";

export interface DeckEntry {
  login: string;
  ovr: number;
  type: ElementType;
}

export interface DeckRepo {
  add(owner: string, e: DeckEntry, now: Date): Promise<void>;
  remove(owner: string, login: string): Promise<boolean>;
  has(owner: string, login: string): Promise<boolean>;
  list(owner: string): Promise<DeckEntry[]>;
  count(owner: string): Promise<number>;
}

const k = (s: string) => s.toLowerCase();

export function memoryDeckRepo(): DeckRepo {
  const decks = new Map<string, Map<string, DeckEntry & { at: number }>>();
  const of = (owner: string) => {
    if (!decks.has(k(owner))) decks.set(k(owner), new Map());
    return decks.get(k(owner))!;
  };
  return {
    async add(owner, e, now) {
      of(owner).set(k(e.login), { ...e, at: now.getTime() });
    },
    async remove(owner, login) {
      return of(owner).delete(k(login));
    },
    async has(owner, login) {
      return of(owner).has(k(login));
    },
    async list(owner) {
      return [...of(owner).values()].sort((a, b) => b.at - a.at).map(({ login, ovr, type }) => ({ login, ovr, type }));
    },
    async count(owner) {
      return of(owner).size;
    },
  };
}

export function pgDeckRepo(pool: Pool): DeckRepo {
  return {
    async add(owner, e, now) {
      await pool.query(
        `insert into decks (owner, login, ovr, type, added_at) values ($1, $2, $3, $4, $5)
         on conflict (owner, lower(login)) do update set login = excluded.login, ovr = excluded.ovr, type = excluded.type, added_at = excluded.added_at`,
        [k(owner), e.login, e.ovr, e.type, now],
      );
    },
    async remove(owner, login) {
      const r = await pool.query("delete from decks where owner = $1 and lower(login) = $2", [k(owner), k(login)]);
      return (r.rowCount ?? 0) > 0;
    },
    async has(owner, login) {
      const r = await pool.query("select 1 from decks where owner = $1 and lower(login) = $2", [k(owner), k(login)]);
      return (r.rowCount ?? 0) > 0;
    },
    async list(owner) {
      const r = await pool.query<DeckEntry>("select login, ovr, type from decks where owner = $1 order by added_at desc", [k(owner)]);
      return r.rows;
    },
    async count(owner) {
      const r = await pool.query<{ n: string }>("select count(*) as n from decks where owner = $1", [k(owner)]);
      return Number(r.rows[0].n);
    },
  };
}

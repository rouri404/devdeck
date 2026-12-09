import type { Pool } from "pg";
import { db } from "@/lib/store/db";

export interface PrefsRepo {
  historyHidden(login: string): Promise<boolean>;
  setHistoryHidden(login: string, hidden: boolean): Promise<void>;
}

const low = (s: string) => s.toLowerCase();

export function memoryPrefsRepo(): PrefsRepo {
  const hidden = new Set<string>();
  return {
    async historyHidden(login) {
      return hidden.has(low(login));
    },
    async setHistoryHidden(login, h) {
      if (h) hidden.add(low(login));
      else hidden.delete(low(login));
    },
  };
}

export function pgPrefsRepo(pool: Pool): PrefsRepo {
  return {
    async historyHidden(login) {
      const { rows } = await pool.query("select hide_history from user_prefs where login = $1", [low(login)]);
      return rows[0]?.hide_history === true;
    },
    async setHistoryHidden(login, h) {
      await pool.query(
        "insert into user_prefs (login, hide_history) values ($1, $2) on conflict (login) do update set hide_history = excluded.hide_history",
        [low(login), h],
      );
    },
  };
}

let memory: PrefsRepo | null = null;

export function prefsRepo(): PrefsRepo {
  const pool = db();
  return pool ? pgPrefsRepo(pool) : (memory ??= memoryPrefsRepo());
}

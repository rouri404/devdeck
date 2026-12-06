import { readFileSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

let shared: Pool | null | undefined;

export function pgUrl(url: string): string {
  if (/[?&]uselibpqcompat=true/.test(url)) return url;
  return url.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}

export function db(): Pool | null {
  if (shared !== undefined) return shared;
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) return (shared = null);
  shared = new Pool({ connectionString: pgUrl(url), max: 5, idleTimeoutMillis: 5_000, connectionTimeoutMillis: 5_000 });
  if (process.env.VERCEL) attachDatabasePool(shared);
  return shared;
}

const MIGRATION_LOCK = 4_242_001;

export async function migrate(pool: Pool): Promise<void> {
  const sql = readFileSync(path.join(process.cwd(), "db/schema.sql"), "utf8");
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [MIGRATION_LOCK]);
    await client.query(sql);
  } finally {
    await client.query("select pg_advisory_unlock($1)", [MIGRATION_LOCK]).catch(() => {});
    client.release();
  }
}

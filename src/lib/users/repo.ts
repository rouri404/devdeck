import type { Pool } from "pg";
import type { SessionUser } from "@/lib/auth/session";

export async function saveUser(pool: Pool, u: SessionUser, now: Date): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("delete from users where lower(login) = lower($1) and id <> $2", [u.login, u.id]);
    await client.query(
      `insert into users (id, login, name, avatar_url, created_at, last_login_at) values ($1, $2, $3, $4, $5, $5)
       on conflict (id) do update set login = excluded.login, name = excluded.name, avatar_url = excluded.avatar_url, last_login_at = excluded.last_login_at`,
      [u.id, u.login, u.name, u.avatarUrl, now.toISOString()],
    );
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}

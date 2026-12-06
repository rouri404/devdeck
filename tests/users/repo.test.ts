import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Pool } from "pg";
import { saveUser } from "@/lib/users/repo";
import { TEST_DB, testPool } from "../helpers/db";

describe.skipIf(!TEST_DB)("saveUser no postgres", () => {
  let pool: Pool;
  beforeAll(async () => { pool = await testPool("users"); });
  afterAll(async () => { await pool.end(); });

  test("cria no primeiro login e atualiza nome, login e último acesso depois", async () => {
    await saveUser(pool, { id: 7, login: "Ana", name: "Ana", avatarUrl: "a" }, new Date("2026-12-01T00:00:00Z"));
    await saveUser(pool, { id: 7, login: "ana-dev", name: null, avatarUrl: "b" }, new Date("2026-12-06T00:00:00Z"));
    const { rows } = await pool.query("select login, name, avatar_url, created_at, last_login_at from users where id = 7");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ login: "ana-dev", name: null, avatar_url: "b" });
    expect(rows[0].created_at.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(rows[0].last_login_at.toISOString()).toBe("2026-12-06T00:00:00.000Z");
  });

  test("outro usuário que herdou um login antigo não colide", async () => {
    await saveUser(pool, { id: 1, login: "bia", name: null, avatarUrl: "" }, new Date());
    await saveUser(pool, { id: 1, login: "bia-nova", name: null, avatarUrl: "" }, new Date());
    await saveUser(pool, { id: 2, login: "BIA", name: null, avatarUrl: "" }, new Date());
    const { rows } = await pool.query("select id, login from users where id in (1, 2) order by id");
    expect(rows).toEqual([{ id: "1", login: "bia-nova" }, { id: "2", login: "BIA" }]);
  });
});

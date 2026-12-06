import { afterAll, beforeEach, describe, expect, test } from "vitest";
import type { Pool } from "pg";
import { memoryCardArchive, pgCardArchive, type CardArchive } from "@/lib/card/archive";
import type { GithubSnapshot, HistorySnapshot } from "@/lib/types";
import { TEST_DB, testPool } from "../helpers/db";

const kept = (fetchedAt: string) => ({ ok: true as const, snapshot: { login: "Ana", fetchedAt } as unknown as GithubSnapshot });
const hist = { years: [{ year: 2024, total: 10 }] } as unknown as HistorySnapshot;

const backends: [string, () => Promise<CardArchive>][] = [["memória", async () => memoryCardArchive()]];
let pool: Pool | null = null;
if (TEST_DB) backends.push(["postgres", async () => {
  pool ??= await testPool("cards", "card_histories");
  await pool.query("truncate cards");
  return pgCardArchive(pool);
}]);
afterAll(async () => { await pool?.end(); });

describe.each(backends)("CardArchive em %s", (_name, make) => {
  let a: CardArchive;
  beforeEach(async () => { a = await make(); });

  test("guarda a última carta por login, sem diferenciar maiúsculas", async () => {
    expect(await a.snapshot("ana")).toBeNull();
    await a.putSnapshot("Ana", kept("2026-12-06T10:00:00.000Z"));
    await a.putSnapshot("ana", kept("2026-12-06T12:00:00.000Z"));
    expect(await a.snapshot("ANA")).toEqual(kept("2026-12-06T12:00:00.000Z"));
  });

  test("histórico só volta para o mesmo conjunto de anos", async () => {
    await a.putSnapshot("ana", kept("2026-12-06T12:00:00.000Z"));
    await a.putHistory("ana", "2024,2025", hist);
    expect(await a.history("Ana", "2024,2025")).toEqual(hist);
    expect(await a.history("ana", "2023,2024,2025")).toBeNull();
  });

  test("histórico antes da carta também fica guardado", async () => {
    await a.putHistory("bia", "2024", hist);
    expect(await a.history("bia", "2024")).toEqual(hist);
  });
});

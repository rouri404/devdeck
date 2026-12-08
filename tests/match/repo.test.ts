import { afterAll, beforeEach, describe, expect, test } from "vitest";
import type { Pool } from "pg";
import { memoryMatchRepo, pgMatchRepo, type MatchRepo } from "@/lib/match/repo";
import { join, openTable, startTraining, type MatchState } from "@/lib/match/engine";
import { getRecord } from "@/lib/duel/service";
import { memoryDuelRepo } from "@/lib/duel/repo";
import { memoryKv } from "@/lib/store/kv";
import { makeCard } from "../helpers/card";
import { TEST_DB, testPool } from "../helpers/db";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const [ana, bia, cai] = ["ana", "bia", "cai"].map((l) => makeCard(l, "web", flat(50)));
const T = Date.UTC(2026, 11, 7, 12);

function done(id: string, a = ana, b = bia, winner: MatchState["winner"] = "a", min = 0): MatchState {
  const s = join(openTable(id, a, T + min * 60_000), b, T + min * 60_000) as MatchState;
  return { ...s, status: "fim", winner, endedBy: "combo" };
}

function suite(name: string, make: () => Promise<MatchRepo>) {
  describe(name, () => {
    let repo: MatchRepo;
    beforeEach(async () => {
      repo = await make();
    });
    test("cartel conta desafios e ignora treino", async () => {
      await repo.insert(done("m1", ana, bia, "a", 1), T + 60_000);
      await repo.insert(done("m2", bia, ana, "a", 2), T + 120_000);
      await repo.insert(done("m3", ana, cai, "empate", 3), T + 180_000);
      await repo.insert({ ...startTraining("t1", ana, bia, T), status: "fim", winner: "a", endedBy: "combo" }, T + 240_000);
      await repo.insert(done("m1", ana, bia, "b", 9), T + 600_000);
      expect(await repo.record("ANA")).toEqual({ v: 1, d: 1, e: 1 });
      const recent = await repo.recent("ana", 10);
      expect(recent.map((r) => r.id)).toEqual(["t1", "m3", "m2", "m1"]);
      expect(recent[0]).toMatchObject({ mode: "treino", a: "ana", b: "bia", winner: "a" });
    });
  });
}

suite("memória", async () => memoryMatchRepo());

const pools: Pool[] = [];
describe.skipIf(!TEST_DB)("postgres", () => {
  afterAll(async () => {
    await Promise.all(pools.map((p) => p.end()));
  });
  suite("pg", async () => {
    const p = await testPool("matches");
    pools.push(p);
    return pgMatchRepo(p);
  });
});

test("getRecord soma duelos e lutas", async () => {
  const matches = memoryMatchRepo();
  await matches.insert(done("m1", ana, bia, "a"), T);
  expect(await getRecord({ repo: memoryDuelRepo(), kv: memoryKv(), matches }, "ana")).toEqual({ v: 1, d: 0, e: 0 });
});

import { afterAll, beforeEach, describe, expect, test } from "vitest";
import type { Pool } from "pg";
import { memoryDuelRepo, pgDuelRepo, type DuelRepo } from "@/lib/duel/repo";
import type { Duel } from "@/lib/duel/service";
import { duel as play } from "@/lib/rules/duel";
import { fighterOf } from "@/lib/rules/duel";
import { DECK } from "../helpers/card";
import { TEST_DB, testPool } from "../helpers/db";

const t0 = new Date("2026-12-06T12:00:00Z");
const at = (min: number) => new Date(t0.getTime() + min * 60_000);
const [carla, bruno, ana] = [DECK[0], DECK[1], DECK[2]];

function pending(id: string, a = carla, b = bruno, min = 0, mode: Duel["mode"] = "desafio"): Duel {
  return {
    id,
    mode,
    status: "pendente",
    createdAt: at(min).toISOString(),
    expiresAt: at(min + 7 * 24 * 60).toISOString(),
    challenger: { card: a, hand: ["poder", "constancia", "velocidade"] },
    opponent: { login: b.login },
  };
}

function finished(d: Duel, winner: "a" | "b" | "empate", min: number): Duel {
  const r = play(fighterOf(d.challenger.card), d.challenger.hand, fighterOf(bruno), ["poder", "constancia", "velocidade"]);
  return { ...d, status: "concluido", finishedAt: at(min).toISOString(), opponent: { ...d.opponent, card: bruno, hand: ["poder", "constancia", "velocidade"] }, result: { ...r, winner } };
}

const backends: [string, () => Promise<{ repo: DuelRepo; close?: () => Promise<void> }>][] = [["memória", async () => ({ repo: memoryDuelRepo() })]];
let pool: Pool | null = null;
if (TEST_DB) backends.push(["postgres", async () => {
  pool ??= await testPool("duels");
  await pool.query("truncate duels");
  return { repo: pgDuelRepo(pool) };
}]);
afterAll(async () => { await pool?.end(); });

describe.each(backends)("DuelRepo em %s", (_name, make) => {
  let repo: DuelRepo;
  beforeEach(async () => { repo = (await make()).repo; });

  test("guarda e lê o duelo inteiro, e id desconhecido é null", async () => {
    await repo.insert(pending("d1"));
    expect(await repo.get("d1")).toEqual(pending("d1"));
    expect(await repo.get("nada")).toBeNull();
  });

  test("lista do mais novo para o mais antigo, e treino só aparece para quem treinou", async () => {
    await repo.insert(pending("d1", carla, bruno, 0));
    await repo.insert(pending("d2", bruno, carla, 5));
    await repo.insert(pending("t1", carla, ana, 10, "treino"));
    expect((await repo.listFor("Carla-Meetup", 10)).map((d) => d.id)).toEqual(["t1", "d2", "d1"]);
    expect((await repo.listFor(ana.login, 10)).map((d) => d.id)).toEqual([]);
    expect((await repo.listFor(carla.login, 2)).map((d) => d.id)).toEqual(["t1", "d2"]);
  });

  test("conclui só uma vez, e não conclui depois de expirar", async () => {
    await repo.insert(pending("d1"));
    expect(await repo.finish(finished(pending("d1"), "a", 1), at(1))).toBe(true);
    expect(await repo.finish(finished(pending("d1"), "b", 2), at(2))).toBe(false);
    expect((await repo.get("d1"))?.result?.winner).toBe("a");

    await repo.insert(pending("d2"));
    expect(await repo.finish(finished(pending("d2"), "a", 1), at(8 * 24 * 60))).toBe(false);
    expect((await repo.get("d2"))?.status).toBe("pendente");
  });

  test("cartel conta vitórias, derrotas e empates só de desafios concluídos", async () => {
    await repo.insert(pending("d1", carla, bruno, 0));
    await repo.insert(pending("d2", carla, bruno, 1));
    await repo.insert(pending("d3", bruno, carla, 2));
    await repo.insert(pending("d4", carla, bruno, 3));
    await repo.finish(finished(pending("d1", carla, bruno, 0), "a", 5), at(5));
    await repo.finish(finished(pending("d2", carla, bruno, 1), "empate", 5), at(5));
    await repo.finish(finished(pending("d3", bruno, carla, 2), "a", 5), at(5));
    expect(await repo.record("CARLA-meetup")).toEqual({ v: 1, d: 1, e: 1 });
    expect(await repo.record(bruno.login)).toEqual({ v: 1, d: 1, e: 1 });
    expect(await repo.record(ana.login)).toEqual({ v: 0, d: 0, e: 0 });
  });

  test("espera conta desafios pendentes e não expirados em que o dev é o desafiado", async () => {
    await repo.insert(pending("d1", carla, bruno, 0));
    await repo.insert(pending("d2", bruno, carla, 0));
    await repo.insert(pending("d3", carla, bruno, -8 * 24 * 60));
    expect(await repo.waiting("Bruno-OSS", at(1))).toBe(1);
    await repo.finish(finished(pending("d1", carla, bruno, 0), "a", 2), at(2));
    expect(await repo.waiting(bruno.login, at(3))).toBe(0);
  });
});

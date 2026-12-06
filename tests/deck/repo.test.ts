import { afterAll, describe, expect, test } from "vitest";
import { memoryDeckRepo, pgDeckRepo, type DeckRepo } from "@/lib/deck/repo";
import { TEST_DB, testPool } from "../helpers/db";

const at = (m: number) => new Date(Date.UTC(2026, 11, 6, 12, m));
const e = (login: string, ovr = 50, type = "web" as const) => ({ login, ovr, type });

function contract(name: string, make: () => Promise<DeckRepo>) {
  describe(name, () => {
    test("guarda, lista do mais recente ao mais antigo e ignora caixa do dono", async () => {
      const r = await make();
      await r.add("Ana", e("torvalds", 81, "metal" as never), at(1));
      await r.add("ana", e("gaearon"), at(2));
      expect((await r.list("ANA")).map((x) => x.login)).toEqual(["gaearon", "torvalds"]);
      expect((await r.list("ana"))[1]).toMatchObject({ login: "torvalds", ovr: 81, type: "metal" });
    });

    test("guardar de novo atualiza a carta e sobe para o topo, sem duplicar", async () => {
      const r = await make();
      await r.add("bia", e("torvalds", 70), at(1));
      await r.add("bia", e("gaearon"), at(2));
      await r.add("bia", e("Torvalds", 81), at(3));
      const l = await r.list("bia");
      expect(l.map((x) => x.login.toLowerCase())).toEqual(["torvalds", "gaearon"]);
      expect(l[0].ovr).toBe(81);
    });

    test("tira do deck e diz se estava lá", async () => {
      const r = await make();
      await r.add("caio", e("torvalds"), at(1));
      expect(await r.has("caio", "TORVALDS")).toBe(true);
      expect(await r.remove("caio", "torvalds")).toBe(true);
      expect(await r.remove("caio", "torvalds")).toBe(false);
      expect(await r.has("caio", "torvalds")).toBe(false);
    });

    test("conta as cartas do dono", async () => {
      const r = await make();
      await r.add("davi", e("a"), at(1));
      await r.add("davi", e("b"), at(2));
      await r.add("outro", e("c"), at(3));
      expect(await r.count("davi")).toBe(2);
    });
  });
}

contract("memoryDeckRepo", async () => memoryDeckRepo());

const pools: Array<{ end: () => Promise<void> }> = [];
describe.skipIf(!TEST_DB)("pgDeckRepo", () => {
  contract("no Postgres", async () => {
    const pool = await testPool("decks");
    pools.push(pool);
    return pgDeckRepo(pool);
  });
});
afterAll(async () => {
  await Promise.all(pools.map((p) => p.end()));
});

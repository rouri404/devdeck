import { describe, expect, test } from "vitest";
import { memoryDeckRepo } from "@/lib/deck/repo";
import { DECK_LIMIT, saveToDeck } from "@/lib/deck/service";

const card = (login: string) => ({ login, ovr: 60, type: "dados" as const });

describe("saveToDeck", () => {
  test("guarda a carta de outro dev", async () => {
    const repo = memoryDeckRepo();
    expect(await saveToDeck(repo, "ana", card("torvalds"), new Date())).toEqual({ ok: true });
    expect(await repo.has("ana", "torvalds")).toBe(true);
  });

  test("não guarda a própria carta", async () => {
    expect(await saveToDeck(memoryDeckRepo(), "Ana", card("ana"), new Date())).toEqual({ ok: false, code: "SELF" });
  });

  test(`para em ${DECK_LIMIT} cartas, mas deixa atualizar uma que já está lá`, async () => {
    const repo = memoryDeckRepo();
    for (let i = 0; i < DECK_LIMIT; i++) await repo.add("ana", card(`dev${i}`), new Date(i * 1000));
    expect(await saveToDeck(repo, "ana", card("novo"), new Date())).toEqual({ ok: false, code: "FULL" });
    expect(await saveToDeck(repo, "ana", card("dev3"), new Date())).toEqual({ ok: true });
  });
});

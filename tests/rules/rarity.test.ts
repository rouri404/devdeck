import { describe, expect, test } from "vitest";
import { computeRarity } from "@/lib/rules/rarity";

describe("raridade", () => {
  test.each([
    [5, 30, "comum"],
    [120, 180, "rara"],
    [1000, 30, "rara"],
    [3000, 100, "lendaria"],
    [10000, 0, "rara"],
  ] as const)("S=%i, A90=%i → %s (tabela de §4.4)", (S, A90, tier) => {
    expect(computeRarity(S, A90).tier).toBe(tier);
  });
  test("o score não é arredondado", () => {
    expect(computeRarity(120, 180).score).toBeCloseTo(68.0, 1);
    expect(computeRarity(5, 30).score).toBeCloseTo(35.4, 1);
  });
  test("sem 1.000 estrelas nunca é lendária, mesmo com score alto", () => {
    const r = computeRarity(999, 400);
    expect(r.score).toBeGreaterThanOrEqual(85);
    expect(r.tier).toBe("rara");
  });
  test("lendária exige A90 >= 30", () => {
    expect(computeRarity(50000, 29).tier).toBe("rara");
  });
  test("A90 = 0 limita a rara", () => {
    expect(computeRarity(50000, 0).tier).toBe("rara");
  });
});

describe("score em aritmética exata", () => {
  test("0,6·96 + 0,4·0 é exatamente 57,6", () => {
    expect(computeRarity(3700, 0).score).toBe(57.6);
  });
});

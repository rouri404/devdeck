import { describe, expect, test } from "vitest";
import { dioramaSvg } from "@/lib/card/diorama";

const langs = [{ color: "#dea584", level: 5 }, { color: "#00ADD8", level: 4 }, { color: "#89e051", level: 3 }, { color: "#555555", level: 3 }];
const base = { seed: "exemplo-dev", type: "metal" as const, stage: 3, langs, activity: 55, tier: "rara" as const };
const buildings = (svg: string) => [...svg.matchAll(/data-part="building" data-h="(\d+)"/g)].map((m) => Number(m[1]));

describe("dioramaSvg", () => {
  test("é determinística para a mesma entrada", () => {
    expect(dioramaSvg(base)).toBe(dioramaSvg(base));
  });

  test("logins diferentes montam bases diferentes", () => {
    expect(dioramaSvg({ ...base, seed: "outro-dev" })).not.toBe(dioramaSvg(base));
  });

  test("no estágio bit é um terreno em obra, sem prédios", () => {
    const svg = dioramaSvg({ ...base, stage: 0 });
    expect(svg).toContain('data-part="plot"');
    expect(buildings(svg)).toHaveLength(0);
  });

  test("cada estágio libera mais prédios, um por linguagem", () => {
    expect(buildings(dioramaSvg({ ...base, stage: 1 }))).toHaveLength(1);
    expect(buildings(dioramaSvg({ ...base, stage: 3 }))).toHaveLength(3);
    expect(buildings(dioramaSvg({ ...base, stage: 5 }))).toHaveLength(4);
  });

  test("nível maior ergue prédio mais alto, e a cor vem da linguagem", () => {
    const svg = dioramaSvg({ ...base, stage: 2, langs: [{ color: "#dea584", level: 6 }, { color: "#00add8", level: 1 }] });
    const [a, b] = buildings(svg).sort((x, y) => y - x);
    expect(a).toBeGreaterThan(b);
    expect(svg.toLowerCase()).toContain("#dea584");
  });

  test("cada tipo tem um telhado próprio no prédio principal", () => {
    const types = ["metal", "corporativo", "mobile", "web", "script", "dados", "lambda", "neutro"] as const;
    const roofs = types.map((type) => dioramaSvg({ ...base, type }).match(/<g data-part="roof"[^>]*>(.*?)<\/g>/)?.[1]);
    expect(roofs.every(Boolean)).toBe(true);
    expect(new Set(roofs).size).toBe(types.length);
  });

  test("só a lendária ganha bandeira, e só gigabyte em diante ganha brilhos", () => {
    expect(dioramaSvg({ ...base, tier: "lendaria" })).toContain('data-part="flag"');
    expect(dioramaSvg(base)).not.toContain('data-part="flag"');
    expect(dioramaSvg({ ...base, stage: 4 })).toContain('data-part="sparkles"');
    expect(dioramaSvg(base)).not.toContain('data-part="sparkles"');
  });

  test("cores inválidas viram a cor do tipo e nada sai como NaN", () => {
    const svg = dioramaSvg({ ...base, langs: [{ color: '"><script>', level: Number.NaN }, { color: null, level: 2 }], activity: Number.NaN });
    expect(svg).not.toContain("<script");
    expect(svg).not.toContain("NaN");
  });

  test("sem linguagens ainda ergue um prédio na cor do tipo", () => {
    const svg = dioramaSvg({ ...base, langs: [] });
    expect(buildings(svg)).toHaveLength(1);
    expect(svg).not.toContain("NaN");
  });
});

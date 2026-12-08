import { describe, expect, test } from "vitest";
import { buildDeck, hasWon, resolveRound, shuffle, type Element, type LiveCard } from "@/lib/rules/match";
import type { CodexEntry } from "@/lib/types";
import { makeCard } from "../helpers/card";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const lang = (name: string, level: 1 | 2 | 3 | 4 | 5 | 6, repos: number): CodexEntry => ({
  id: null, name, color: "#123456", type: "web", level, repos, stars: 0, bytes: 0, firstSeen: "2020-01-01",
});
const c = (element: Element, value: number, l = "js"): LiveCard => ({ id: `${element}-${value}-${l}`, element, value, lang: l, color: "#000" });

describe("buildDeck", () => {
  test("15 cartas, 5 por elemento, de 2 a 12, determinístico", () => {
    const card = { ...makeCard("ana", "web", flat(60)), codex: [lang("TypeScript", 4, 10), lang("Go", 3, 5), lang("Rust", 2, 3)] };
    const d = buildDeck(card);
    expect(d).toHaveLength(15);
    for (const e of ["teste", "bug", "deploy"] as const) expect(d.filter((x) => x.element === e)).toHaveLength(5);
    for (const x of d) expect(Number.isInteger(x.value) && x.value >= 2 && x.value <= 12).toBe(true);
    expect(new Set(d.map((x) => x.id)).size).toBe(15);
    expect(buildDeck(card)).toEqual(d);
  });

  test("números vêm dos stats de cada elemento", () => {
    const top = buildDeck(makeCard("a", "web", flat(99)));
    expect(top.filter((x) => x.element === "teste").map((x) => x.value).sort((a, b) => a - b)).toEqual([8, 9, 10, 11, 12]);
    const low = buildDeck(makeCard("b", "web", flat(0)));
    expect(low.filter((x) => x.element === "bug").map((x) => x.value).sort((a, b) => a - b)).toEqual([2, 2, 2, 3, 4]);
    const mixed = buildDeck(makeCard("c", "web", { poder: 99, carisma: 99, constancia: 0, sinergia: 0, velocidade: 0, versatilidade: 0 }));
    expect(Math.max(...mixed.filter((x) => x.element === "deploy").map((x) => x.value))).toBe(12);
    expect(Math.max(...mixed.filter((x) => x.element === "teste").map((x) => x.value))).toBe(4);
  });

  test("cada elemento tem pelo menos 3 linguagens, mesmo sem Codex", () => {
    for (const codex of [[], [lang("Python", 5, 40)]]) {
      const d = buildDeck({ ...makeCard("x", "dados", flat(50)), codex });
      for (const e of ["teste", "bug", "deploy"] as const) expect(new Set(d.filter((x) => x.element === e).map((x) => x.lang)).size).toBeGreaterThanOrEqual(3);
    }
    const one = buildDeck({ ...makeCard("x", "dados", flat(50)), codex: [lang("Python", 5, 40)] });
    expect(one.some((x) => x.lang === "Python")).toBe(true);
    expect(one.some((x) => x.lang === "neutro-1")).toBe(true);
  });

  test("linguagens por nível e depois repositórios", () => {
    const d = buildDeck({ ...makeCard("x", "web", flat(50)), codex: [lang("C", 2, 50), lang("Go", 4, 1), lang("Zig", 4, 9)] });
    expect(d.find((x) => x.id === "teste-0")!.lang).toBe("Zig");
  });
});

describe("shuffle", () => {
  test("mesma semente, mesma ordem; outra semente, outra ordem; sem perder itens", () => {
    const xs = Array.from({ length: 15 }, (_, i) => i);
    expect(shuffle(xs, "s1")).toEqual(shuffle(xs, "s1"));
    expect(shuffle(xs, "s1")).not.toEqual(shuffle(xs, "s2"));
    expect([...shuffle(xs, "s1")].sort((a, b) => a - b)).toEqual(xs);
    expect(xs).toEqual(Array.from({ length: 15 }, (_, i) => i));
  });
});

describe("resolveRound", () => {
  test("ciclo e número", () => {
    expect(resolveRound(c("teste", 2), c("bug", 12))).toBe("a");
    expect(resolveRound(c("bug", 12), c("teste", 2))).toBe("b");
    expect(resolveRound(c("deploy", 3), c("teste", 9))).toBe("a");
    expect(resolveRound(c("bug", 3), c("deploy", 9))).toBe("a");
    expect(resolveRound(c("teste", 3), c("teste", 9))).toBe("b");
    expect(resolveRound(c("bug", 7), c("bug", 7))).toBe("empate");
  });
});

describe("hasWon", () => {
  test("três elementos diferentes ou três linguagens no mesmo elemento", () => {
    expect(hasWon([c("teste", 2), c("bug", 2), c("deploy", 2)])).toBe(true);
    expect(hasWon([c("teste", 2, "js"), c("teste", 3, "py"), c("teste", 4, "go")])).toBe(true);
    expect(hasWon([c("teste", 2, "js"), c("teste", 3, "js"), c("teste", 4, "py")])).toBe(false);
    expect(hasWon([c("teste", 2), c("bug", 2)])).toBe(false);
  });
});

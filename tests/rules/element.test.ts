import { describe, expect, test } from "vitest";
import { ADVANTAGE_LINE, beats, typeOf } from "@/lib/rules/element";
import { buildCodex } from "@/lib/rules/codex";
import type { ElementType } from "@/lib/types";
import { makeRepo } from "../helpers/snapshot";

const CYCLE: ElementType[] = ["metal", "corporativo", "mobile", "web", "script", "dados", "lambda"];

describe("typeOf", () => {
  test("sem espécies o tipo é neutro", () => expect(typeOf([])).toBe("neutro"));
  test("vem da espécie de maior nível", () => {
    const repos = [
      makeRepo({ primaryLanguage: "Python", languages: [{ name: "Python", color: null, bytes: 1 }] }),
      makeRepo({ primaryLanguage: "Python", languages: [{ name: "Python", color: null, bytes: 1 }] }),
      makeRepo({ primaryLanguage: "Rust", languages: [{ name: "Rust", color: null, bytes: 999 }] }),
    ];
    expect(typeOf(buildCodex(repos))).toBe("dados");
  });
  test("espécie não catalogada no topo dá neutro", () => {
    expect(typeOf(buildCodex([makeRepo({ primaryLanguage: "Hack", languages: [{ name: "Hack", color: null, bytes: 9 }] })]))).toBe("neutro");
  });
});

describe("beats", () => {
  test("cada tipo vence o seguinte do ciclo, e lambda vence metal", () => {
    CYCLE.forEach((t, i) => expect(beats(t, CYCLE[(i + 1) % CYCLE.length]), t).toBe(true));
    expect(beats("lambda", "metal")).toBe(true);
    expect(beats("metal", "lambda")).toBe(false);
  });
  test("ninguém vence a si mesmo, e neutro nunca vence nem perde", () => {
    for (const t of [...CYCLE, "neutro" as const]) {
      expect(beats(t, t)).toBe(false);
      expect(beats("neutro", t)).toBe(false);
      expect(beats(t, "neutro")).toBe(false);
    }
  });
  test("cada tipo do ciclo tem uma frase de vantagem", () => {
    for (const t of CYCLE) expect(ADVANTAGE_LINE[t as Exclude<ElementType, "neutro">].length).toBeGreaterThan(10);
  });
});

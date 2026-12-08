import { describe, expect, test } from "vitest";
import { roundText, winText } from "@/components/match/how-text";
import type { Element, LiveCard } from "@/lib/rules/match";

const c = (element: Element, value: number, lang = "Go"): LiveCard => ({ id: `${element}-${value}-${lang}`, element, value, lang, color: "#000" });

describe("roundText", () => {
  test("elemento que vence", () => {
    expect(roundText(c("teste", 3), c("bug", 11))).toEqual({ who: "voce", line: "teste pega bug. Você guarda a carta" });
  });
  test("elemento que perde", () => {
    expect(roundText(c("deploy", 12), c("bug", 2))).toEqual({ who: "oponente", line: "bug derruba deploy. O oponente guarda a carta" });
  });
  test("mesmo elemento decide pelo número", () => {
    expect(roundText(c("bug", 9), c("bug", 7))).toEqual({ who: "voce", line: "Mesmo elemento, 9 contra 7. Você guarda a carta" });
    expect(roundText(c("bug", 4), c("bug", 7)).who).toBe("oponente");
  });
  test("empate", () => {
    expect(roundText(c("bug", 7), c("bug", 7))).toEqual({ who: "empate", line: "Mesmo elemento, mesmo número. Ninguém guarda" });
  });
});

describe("winText", () => {
  test("três elementos", () => {
    expect(winText([c("teste", 3), c("bug", 4), c("deploy", 5)])).toEqual({ won: true, line: "Vitória: três elementos diferentes" });
  });
  test("mesmo elemento em três linguagens", () => {
    expect(winText([c("bug", 3, "Go"), c("bug", 4, "Rust"), c("bug", 5, "TypeScript")])).toEqual({ won: true, line: "Vitória: bug em três linguagens" });
  });
  test("ainda não", () => {
    expect(winText([c("bug", 3, "Go"), c("bug", 4, "Go"), c("teste", 5)]).won).toBe(false);
    expect(winText([]).line).toBe("Nenhuma carta guardada");
    expect(winText([c("bug", 3, "Go"), c("bug", 4, "Go"), c("teste", 5)]).line).toBe("Ainda não");
  });
});

import { describe, expect, test } from "vitest";
import { parseCardFile, parseImageParams } from "@/lib/card-image/params";

const q = (s: string) => new URLSearchParams(s);

describe("parseCardFile", () => {
  test("separa login e formato", () => {
    expect(parseCardFile("Torvalds.svg")).toEqual({ login: "torvalds", format: "svg" });
    expect(parseCardFile("exemplo-dev.png")).toEqual({ login: "exemplo-dev", format: "png" });
  });
  test("recusa outra extensão ou nenhuma", () => {
    expect(parseCardFile("torvalds.gif")).toBeNull();
    expect(parseCardFile("torvalds")).toBeNull();
  });
});

describe("parseImageParams", () => {
  test("padrões: tema escuro, português, escala 2 no PNG", () => {
    expect(parseImageParams(q(""), "png")).toEqual({ ok: true, theme: "dark", lang: "pt", scale: 2 });
    expect(parseImageParams(q(""), "svg")).toEqual({ ok: true, theme: "dark", lang: "pt", scale: 1 });
  });
  test("aceita os valores válidos", () => {
    expect(parseImageParams(q("theme=light&lang=en&scale=1"), "png")).toEqual({ ok: true, theme: "light", lang: "en", scale: 1 });
  });
  test.each(["foo=1", "theme=blue", "lang=es", "scale=3", "scale=1&scale=2"])("recusa %s no PNG", (s) => {
    expect(parseImageParams(q(s), "png").ok).toBe(false);
  });
  test("scale não existe no SVG", () => {
    expect(parseImageParams(q("scale=1"), "svg").ok).toBe(false);
  });
  test("layout compacto ainda não existe", () => {
    expect(parseImageParams(q("layout=compact"), "png").ok).toBe(false);
    expect(parseImageParams(q("layout=card"), "png").ok).toBe(true);
  });
});

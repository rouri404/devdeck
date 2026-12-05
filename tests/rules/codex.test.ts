import { describe, expect, test } from "vitest";
import catalog from "@/lib/rules/codex-catalog.json";
import { buildCodex, repoCountsFor, speciesLevel, topSpecies } from "@/lib/rules/codex";
import { makeRepo } from "../helpers/snapshot";

const lang = (name: string, bytes: number) => ({ name, color: null, bytes });

describe("speciesLevel", () => {
  test("CA-4.2: n = 1, 2, 3, 4, 8, 16, 32, 100 dão os níveis 1, 2, 2, 3, 4, 5, 6, 6", () => {
    expect([1, 2, 3, 4, 8, 16, 32, 100].map(speciesLevel)).toEqual([1, 2, 2, 3, 4, 5, 6, 6]);
  });
});

describe("repoCountsFor", () => {
  test("conta pela linguagem primária", () => {
    const r = makeRepo({ primaryLanguage: "Go", languages: [lang("Go", 10), lang("Shell", 90)] });
    expect(repoCountsFor(r, "Go")).toBe(true);
  });
  test("conta com 20% dos bytes, mas não com 19,9%", () => {
    expect(repoCountsFor(makeRepo({ primaryLanguage: "Go", languages: [lang("Go", 800), lang("Shell", 200)] }), "Shell")).toBe(true);
    expect(repoCountsFor(makeRepo({ primaryLanguage: "Go", languages: [lang("Go", 801), lang("Shell", 199)] }), "Shell")).toBe(false);
  });
  test("repositório sem linguagem não conta e não quebra", () => {
    const r = makeRepo({ primaryLanguage: null, languages: [] });
    expect(repoCountsFor(r, "Go")).toBe(false);
    expect(buildCodex([r])).toEqual([]);
  });
});

describe("buildCodex", () => {
  test("agrega repositórios, estrelas, bytes e primeira aparição por espécie", () => {
    const codex = buildCodex([
      makeRepo({ name: "a", stars: 5, createdAt: "2020-01-01T00:00:00Z", primaryLanguage: "Go", languages: [lang("Go", 900), lang("Shell", 100)] }),
      makeRepo({ name: "b", stars: 7, createdAt: "2019-06-01T00:00:00Z", primaryLanguage: "Go", languages: [lang("Go", 300)] }),
    ]);
    expect(codex).toHaveLength(1); // Shell tem só 10% em "a"
    expect(codex[0]).toMatchObject({ id: 55, name: "Go", type: "metal", level: 2, repos: 2, stars: 12, bytes: 1200, firstSeen: "2019-06-01T00:00:00Z" });
    expect(codex[0].color).toBe(catalog.find((c) => c.linguistName === "Go")!.color);
  });

  test("linguagem fora do catálogo vira espécie não catalogada", () => {
    const codex = buildCodex([makeRepo({ primaryLanguage: "Hack", languages: [lang("Hack", 50)] })]);
    expect(codex).toEqual([expect.objectContaining({ id: null, name: "Hack", type: "neutro", level: 1 })]);
  });

  test("ordena por nível e desempata por bytes: Go antes de Shell", () => {
    const go = (i: number) => makeRepo({ name: `go${i}`, primaryLanguage: "Go", languages: [lang("Go", 1000)] });
    const sh = (i: number) => makeRepo({ name: `sh${i}`, primaryLanguage: "Shell", languages: [lang("Shell", 10)] });
    const repos = [0, 1, 2, 3].flatMap((i) => [sh(i), go(i)]);
    expect(topSpecies(buildCodex(repos)).map((e) => e.name)).toEqual(["Go", "Shell"]);
    expect(buildCodex(repos).map((e) => e.level)).toEqual([3, 3]);
  });

  test("topSpecies devolve no máximo 3", () => {
    const repos = ["Go", "Rust", "C", "Zig"].map((l) => makeRepo({ primaryLanguage: l, languages: [lang(l, 10)] }));
    expect(topSpecies(buildCodex(repos))).toHaveLength(3);
  });
});

describe("catálogo", () => {
  test("80 espécies, numeradas de 1 a 80 pelo ano de criação, começando em Assembly", () => {
    expect(catalog).toHaveLength(80);
    expect(catalog.map((c) => c.id)).toEqual(Array.from({ length: 80 }, (_, i) => i + 1));
    expect(catalog[0].linguistName).toBe("Assembly");
    const years = catalog.map((c) => c.year);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
  });

  test("as linguagens da tabela de §4.3 têm o tipo da tabela", () => {
    const table: Record<string, string[]> = {
      metal: ["C", "C++", "Rust", "Go", "Zig", "Assembly"],
      corporativo: ["Java", "C#", "Visual Basic .NET", "COBOL", "Groovy"],
      mobile: ["Kotlin", "Swift", "Dart", "Objective-C"],
      web: ["JavaScript", "TypeScript", "HTML", "CSS", "SCSS", "PHP", "Vue", "Svelte", "Astro"],
      script: ["Shell", "Ruby", "Perl", "Lua", "PowerShell", "Nix", "HCL", "Dockerfile"],
      dados: ["Python", "R", "Julia", "Jupyter Notebook", "SQL", "MATLAB"],
      lambda: ["Haskell", "Elixir", "Erlang", "Clojure", "Scala", "OCaml", "F#", "Elm"],
    };
    for (const [type, langs] of Object.entries(table))
      for (const l of langs) expect(catalog.find((c) => c.linguistName === l)?.type, l).toBe(type);
    const inTable = new Set(Object.values(table).flat());
    for (const c of catalog) if (!inTable.has(c.linguistName)) expect(c.type, c.linguistName).toBe("neutro");
  });
});

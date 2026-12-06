import { describe, expect, test } from "vitest";
import { formatCard } from "@/lib/card/format";
import { buildCard } from "@/lib/rules/card";
import { NOW, exemploDevHistory, exemploDevSnapshot } from "../fixtures/snapshots/exemplo-dev";
import { makeSnapshot } from "../helpers/snapshot";

describe("formatCard", () => {
  const text = formatCard(buildCard(exemploDevSnapshot, exemploDevHistory, NOW));

  test("mostra login, OVR, raridade, tipo e série", () => {
    expect(text).toContain("@exemplo-dev");
    expect(text).toContain("OVR 61");
    expect(text).toContain("rara");
    expect(text).toContain("metal");
    expect(text).toMatch(/#[0-9A-F]{4}/);
  });

  test("tem uma linha por stat, com nome e valor", () => {
    const expected = { poder: 52, constância: 55, velocidade: 84, sinergia: 70, versatilidade: 50, carisma: 48 };
    for (const [stat, v] of Object.entries(expected)) expect(text).toMatch(new RegExp(`${stat}\\s+.*\\b${v}\\b`));
  });

  test("mostra estágio, xp, próximo limiar, espécies e versão das regras", () => {
    expect(text).toContain("kilobyte");
    expect(text).toContain("2.992 xp");
    expect(text).toContain("10.000");
    for (const l of ["Rust", "Go", "Python"]) expect(text).toContain(l);
    expect(text).toContain("rules@2026.1");
  });

  test("avisa de perfil vazio e de dados parciais", () => {
    expect(formatCard(buildCard(makeSnapshot({ createdAt: "2026-11-01T00:00:00Z" }), null, NOW))).toContain("carta em branco");
    expect(formatCard(buildCard({ ...exemploDevSnapshot, partialData: true }, null, NOW))).toContain("primeiros 300 repositórios");
  });
});

import { describe, expect, test } from "vitest";
import { pickYear, yearChange, yearRows } from "@/lib/me/dashboard";

const t = (commits: number, prs = 0, reviews = 0, issues = 0, reposCreated = 0) => ({ commits, prs, reviews, issues, reposCreated });
const snap = { contributionYears: [2026, 2024, 2025], currentYear: t(400, 10, 5, 3, 2), fetchedAt: "2026-12-06T12:00:00Z" };
const history = { fetchedAt: "2026-12-06T12:00:00Z", years: { 2024: t(100), 2025: t(300, 20, 0, 0, 1) } };

describe("yearRows", () => {
  test("um ano por linha, em ordem, com o ano atual vindo da consulta principal", () => {
    const rows = yearRows(snap, history);
    expect(rows.map((r) => r.year)).toEqual([2024, 2025, 2026]);
    expect(rows[2]).toEqual({ year: 2026, total: 418, xp: 400 + 50 + 15 + 6 + 20, current: true });
    expect(rows[1]).toEqual({ year: 2025, total: 320, xp: 300 + 100 + 10, current: false });
  });

  test("ano passado sem histórico fica sem número, em vez de zero", () => {
    const rows = yearRows(snap, null);
    expect(rows[0]).toEqual({ year: 2024, total: null, xp: null, current: false });
    expect(rows[2].total).toBe(418);
  });

  test("perfil sem contribuições ainda mostra o ano atual", () => {
    expect(yearRows({ ...snap, contributionYears: [] }, null).map((r) => r.year)).toEqual([2026]);
  });
});

describe("pickYear", () => {
  const rows = yearRows(snap, history);
  test("aceita um ano que existe", () => expect(pickYear(rows, "2025")).toBe(2025));
  test("cai no ano atual com valor ausente, inválido ou fora da lista", () => {
    expect(pickYear(rows, undefined)).toBe(2026);
    expect(pickYear(rows, "abc")).toBe(2026);
    expect(pickYear(rows, "2019")).toBe(2026);
    expect(pickYear(rows, ["2024", "2025"])).toBe(2024);
  });
});

describe("yearChange", () => {
  const rows = yearRows(snap, history);
  test("compara com o ano anterior", () => expect(yearChange(rows, 2026)).toEqual({ total: 418, prev: 320, delta: 98 }));
  test("primeiro ano não tem com o que comparar", () => expect(yearChange(rows, 2024)).toEqual({ total: 100, prev: null, delta: null }));
  test("ano anterior sem histórico não vira comparação", () => {
    expect(yearChange(yearRows(snap, null), 2026)).toEqual({ total: 418, prev: null, delta: null });
  });
});

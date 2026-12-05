import { describe, expect, test } from "vitest";
import { stageOf, totalXp, yearXp } from "@/lib/rules/evolution";

const t = (commits: number, prs = 0, reviews = 0, issues = 0, reposCreated = 0) => ({ commits, prs, reviews, issues, reposCreated });

describe("evolução", () => {
  test("teto de 5.000 commits por ano", () => expect(yearXp(t(8000))).toBe(5000));
  test("ano típico vale 890", () => expect(yearXp(t(500, 50, 30, 10, 3))).toBe(890));
  test("XP total soma os anos passados, o ano corrente e 100 por ano de conta", () => {
    const history = { fetchedAt: "", years: { 2024: t(1500), 2025: t(1500), 2026: t(9999) } };
    expect(totalXp(history, t(1000), 5, 2026)).toBe(4500); // o 2026 do histórico é ignorado: o ano corrente vem de currentYear
  });
  test("sem histórico, conta só o ano corrente e o bônus", () => expect(totalXp(null, t(100), 2, 2026)).toBe(300));
  test("limiar exato entre byte e kilobyte", () => {
    expect(stageOf(2499).stage).toBe("byte");
    expect(stageOf(2500).stage).toBe("kilobyte");
  });
  test("progresso até o próximo estágio", () => {
    expect(stageOf(0)).toEqual({ stage: "bit", nextStageXp: 500 });
    expect(stageOf(9200)).toEqual({ stage: "kilobyte", nextStageXp: 10000 });
    expect(stageOf(80000)).toEqual({ stage: "terabyte", nextStageXp: null });
  });
});

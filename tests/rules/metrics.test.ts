import { describe, expect, test } from "vitest";
import { deriveMetrics } from "@/lib/rules/metrics";
import { activityCalendar, makeRepo, makeSnapshot } from "../helpers/snapshot";

const now = new Date("2026-12-05T12:00:00Z");

describe("deriveMetrics", () => {
  test("AD365 e A90 vêm do calendário em UTC", () => {
    const m = deriveMetrics(makeSnapshot({ lastYear: { commits: 0, prs: 0, reviews: 0, issues: 0, reposCreated: 0, calendar: activityCalendar("2026-12-05", 140, 180) } }), now);
    expect(m.AD365).toBe(140);
    expect(m.A90).toBe(180);
  });

  test("dias fora da janela não contam", () => {
    const calendar = [
      { date: "2025-12-05", count: 50 }, // 366 dias atrás: fora
      { date: "2026-12-06", count: 50 }, // amanhã: fora
      { date: "2025-12-06", count: 2 },  // 365º dia: dentro do ano, fora dos 90
      { date: "2026-09-07", count: 4 },  // 90º dia: dentro dos 90
      { date: "2026-09-06", count: 8 },  // 91º dia: fora dos 90
    ];
    const m = deriveMetrics(makeSnapshot({ lastYear: { commits: 0, prs: 0, reviews: 0, issues: 0, reposCreated: 0, calendar } }), now);
    expect(m.AD365).toBe(3);
    expect(m.A90).toBe(4);
  });

  test("a virada do dia é em UTC", () => {
    const calendar = [{ date: "2026-12-06", count: 7 }];
    const justAfterMidnight = new Date("2026-12-06T00:30:00Z");
    expect(deriveMetrics(makeSnapshot({ lastYear: { commits: 0, prs: 0, reviews: 0, issues: 0, reposCreated: 0, calendar } }), justAfterMidnight).A90).toBe(7);
  });

  test("S soma as estrelas, arquivados incluídos; R e F vêm do snapshot", () => {
    const s = makeSnapshot({
      repos: [makeRepo({ stars: 100 }), makeRepo({ stars: 20, isArchived: true })],
      repoTotalCount: 7,
      followers: 85,
    });
    const m = deriveMetrics(s, now);
    expect(m.S).toBe(120);
    expect(m.R).toBe(7);
    expect(m.F).toBe(85);
  });

  test("totais do último ano viram C365, PR365, REV365 e ISS365", () => {
    const s = makeSnapshot({ lastYear: { commits: 620, prs: 45, reviews: 30, issues: 12, reposCreated: 2, calendar: [] } });
    expect(deriveMetrics(s, now)).toMatchObject({ C365: 620, PR365: 45, REV365: 30, ISS365: 12 });
  });

  test("Y conta anos completos de conta", () => {
    expect(deriveMetrics(makeSnapshot({ createdAt: "2016-12-06T00:00:00Z" }), now).Y).toBe(9);
    expect(deriveMetrics(makeSnapshot({ createdAt: "2016-12-05T00:00:00Z" }), now).Y).toBe(10);
  });
});

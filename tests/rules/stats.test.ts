import { describe, expect, test } from "vitest";
import { computeOvr, computeStats } from "@/lib/rules/stats";

const exemplo = { S: 120, R: 7, C365: 620, PR365: 45, REV365: 30, ISS365: 12, AD365: 140, A90: 180, F: 85, Y: 8 };

describe("stats", () => {
  test("exemplo trabalhado de §4.2", () => {
    const stats = computeStats(exemplo, 6);
    expect(stats).toEqual({ poder: 52, constancia: 55, velocidade: 84, sinergia: 70, versatilidade: 50, carisma: 48 });
    expect(computeOvr(stats)).toBe(61);
  });
  test("sinergia usa metade das issues", () => {
    expect(computeStats({ ...exemplo, PR365: 0, REV365: 0, ISS365: 2 }, 0).sinergia).toBe(computeStats({ ...exemplo, PR365: 1, REV365: 0, ISS365: 0 }, 0).sinergia);
  });
  test("tudo zerado dá stats e OVR zero", () => {
    const zero = computeStats({ S: 0, R: 0, C365: 0, PR365: 0, REV365: 0, ISS365: 0, AD365: 0, A90: 0, F: 0, Y: 0 }, 0);
    expect(Object.values(zero).every((v) => v === 0)).toBe(true);
    expect(computeOvr(zero)).toBe(0);
  });
});

describe("OVR em aritmética exata", () => {
  test("arredonda 5,5 para 6 e 55,5 para 56", () => {
    const z = { poder: 0, constancia: 0, velocidade: 0, sinergia: 0, versatilidade: 0, carisma: 0 };
    expect(computeOvr({ ...z, sinergia: 36, versatilidade: 1 })).toBe(6);
    expect(computeOvr({ poder: 21, constancia: 54, velocidade: 95, sinergia: 97, versatilidade: 54, carisma: 5 })).toBe(56);
  });
});

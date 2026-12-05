import { describe, expect, test } from "vitest";
import { normLin, normLog } from "@/lib/rules/normalize";

describe("normLog", () => {
  test("segue o exemplo trabalhado de §4.2", () => {
    expect(normLog(120, 10000)).toBe(52);
    expect(normLog(620, 2000)).toBe(84);
  });
  test("zero vale zero e o teto é 99", () => {
    expect(normLog(0, 10000)).toBe(0);
    expect(normLog(1e9, 10000)).toBe(99);
  });
});

describe("normLin", () => {
  test("segue o exemplo trabalhado e limita a 99", () => {
    expect(normLin(140, 250)).toBe(55);
    expect(normLin(500, 250)).toBe(99);
    expect(normLin(0, 12)).toBe(0);
  });
});

import { describe, expect, test } from "vitest";
import { buildCard } from "@/lib/rules/card";
import { calendarHoles, dexLine, moveCost, speciesSymbol, STAT_INFO, topMoves } from "@/lib/card/view";
import { STAT_ORDER } from "@/lib/types";
import { NOW, exemploDevHistory, exemploDevSnapshot } from "../fixtures/snapshots/exemplo-dev";

const card = buildCard(exemploDevSnapshot, exemploDevHistory, NOW);

describe("topMoves", () => {
  test("os golpes são os stats mais altos, em ordem", () => {
    expect(topMoves(card.stats, 2).map((m) => [m.stat, m.value])).toEqual([["velocidade", 84], ["sinergia", 70]]);
  });
  test("empate segue a ordem dos stats", () => {
    const flat = { poder: 50, constancia: 50, velocidade: 50, sinergia: 50, versatilidade: 50, carisma: 50 };
    expect(topMoves(flat, 2).map((m) => m.stat)).toEqual(["poder", "constancia"]);
  });
  test("custo de 1 a 3 marcadores", () => {
    expect([0, 34, 35, 69, 70, 99].map(moveCost)).toEqual([1, 1, 2, 2, 3, 3]);
  });
});

describe("STAT_INFO", () => {
  test("cada stat tem nome de golpe, descrição e a fórmula com o valor bruto", () => {
    for (const s of STAT_ORDER) {
      expect(STAT_INFO[s].move.length).toBeGreaterThan(3);
      expect(STAT_INFO[s].desc.length).toBeGreaterThan(10);
    }
    expect(STAT_INFO.poder.formula(card.raw)).toBe("normLog(estrelas = 120, ref 10.000)");
    expect(STAT_INFO.sinergia.formula(card.raw)).toBe("normLog(PRs 45 + reviews 30 + issues 12 × 0,5, ref 500)");
    expect(STAT_INFO.versatilidade.formula(card.raw)).toBe("normLin(linguagens = 6, ref 12)");
  });
});

describe("dexLine", () => {
  test("diz desde quando a pessoa está no GitHub e quantos repositórios públicos tem", () => {
    expect(dexLine(exemploDevSnapshot)).toBe("No GitHub desde 2018, 7 repositórios públicos");
  });
  test("singular com um repositório", () => {
    expect(dexLine({ ...exemploDevSnapshot, repoTotalCount: 1 })).toBe("No GitHub desde 2018, 1 repositório público");
  });
});

describe("calendarHoles", () => {
  test("um furo por dia ativo, com o total de dias ativos", () => {
    const { days, active } = calendarHoles(exemploDevSnapshot.lastYear.calendar);
    expect(days).toHaveLength(365);
    expect(active).toBe(140);
    expect(days.filter(Boolean)).toHaveLength(140);
  });
  test("o primeiro dia começa na linha do dia da semana certo", () => {
    // 2025-12-06 é sábado (linha 6): o calendário precisa de 6 células vazias antes
    const { offset } = calendarHoles(exemploDevSnapshot.lastYear.calendar);
    expect(offset).toBe(6);
  });
});

describe("speciesSymbol", () => {
  test("usa a abreviação usual e cai nas 3 primeiras letras", () => {
    expect(["Python", "Jupyter Notebook", "C++", "OpenSCAD", "Hack"].map(speciesSymbol)).toEqual(["py", "nb", "c++", "ope", "hac"]);
  });
});

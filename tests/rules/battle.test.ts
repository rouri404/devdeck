import { describe, expect, test } from "vitest";
import { battle } from "@/lib/rules/battle";
import { CONSOLATION, MIRROR_VERDICT, NARRATION } from "@/lib/rules/narration";
import { RULES_VERSION } from "@/lib/rules/version";
import { STAT_ORDER, type BattleResult } from "@/lib/types";
import { DECK, makeCard } from "../helpers/card";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const mirror = (r: BattleResult): BattleResult => ({
  ...r,
  a: r.b, b: r.a,
  typeAdvantage: r.typeAdvantage === "a" ? "b" : r.typeAdvantage === "b" ? "a" : null,
  rounds: r.rounds.map((x) => ({ ...x, a: x.b, b: x.a, aEff: x.bEff, bEff: x.aEff, winner: x.winner === "a" ? "b" : x.winner === "b" ? "a" : "empate" })),
  score: { a: r.score.b, b: r.score.a },
  winner: r.winner === "a" ? "b" : r.winner === "b" ? "a" : "empate",
});

describe("battle", () => {
  test("seis rodadas na ordem de §4.7 e a versão das regras", () => {
    const r = battle(DECK[0], DECK[3]);
    expect(r.rounds.map((x) => x.stat)).toEqual([...STAT_ORDER]);
    expect(r.rulesVersion).toBe(RULES_VERSION);
  });

  test("vantagem de tipo multiplica por 1,15 só do lado de quem vence o tipo", () => {
    const r = battle(makeCard("m", "metal", flat(40)), makeCard("c", "corporativo", flat(40)));
    expect(r.typeAdvantage).toBe("a");
    expect(r.rounds[0].aEff).toBeCloseTo(46);
    expect(r.rounds[0].bEff).toBe(40);
  });

  test("diferença menor que 1 empata a rodada", () => {
    const a = makeCard("a", "neutro", { ...flat(50), poder: 50.5 });
    const r = battle(a, makeCard("b", "neutro", flat(50)));
    expect(r.rounds[0].winner).toBe("empate");
    expect(r.score).toEqual({ a: 0, b: 0 });
  });

  test("desempate pela soma, depois por XP, depois empate técnico", () => {
    // 3 a 3 nas rodadas, mas a soma de a é maior
    const a = makeCard("a", "neutro", { poder: 90, constancia: 90, velocidade: 90, sinergia: 10, versatilidade: 10, carisma: 10 });
    const b = makeCard("b", "neutro", { poder: 20, constancia: 20, velocidade: 20, sinergia: 30, versatilidade: 30, carisma: 30 });
    expect(battle(a, b)).toMatchObject({ winner: "a", decidedBy: "soma" });
    const c = makeCard("c", "neutro", flat(50), 900);
    const d = makeCard("d", "neutro", flat(50), 800);
    expect(battle(c, d)).toMatchObject({ winner: "a", decidedBy: "xp" });
    expect(battle(makeCard("e", "neutro", flat(50), 800), d)).toMatchObject({ winner: "empate", decidedBy: "empate-tecnico" });
  });

  test("é simétrica: inverter os devs espelha o resultado, com a mesma narração", () => {
    for (const a of DECK) for (const b of DECK) {
      if (a === b) continue;
      expect(battle(b, a), `${a.login} x ${b.login}`).toEqual(mirror(battle(a, b)));
    }
  });

  test("é determinística", () => {
    expect(battle(DECK[1], DECK[2])).toEqual(battle(DECK[1], DECK[2]));
  });

  test("batalha espelho empata com a mensagem especial", () => {
    const r = battle(DECK[0], DECK[0]);
    expect(r.winner).toBe("empate");
    expect(r.verdict).toBe(MIRROR_VERDICT);
    expect(MIRROR_VERDICT).toBe("Você enfrentou seu maior rival: você mesmo");
  });

  test("margem de 30 usa o conjunto massacre daquele stat", () => {
    const r = battle(makeCard("forte", "neutro", { ...flat(50), poder: 80 }), makeCard("outro", "neutro", flat(50)));
    const options = NARRATION.poder.massacre.map((t) => t.replaceAll("{vencedor}", "@forte").replaceAll("{oponente}", "@outro"));
    expect(options).toContain(r.rounds[0].narration);
  });

  test("tem 54 frases de narração, nenhuma vazia ou depreciativa", () => {
    const all = STAT_ORDER.flatMap((s) => (["apertada", "clara", "massacre"] as const).flatMap((b) => NARRATION[s][b]));
    expect(all).toHaveLength(54);
    const banned = ["lixo", "inútil", "fraco", "vergonha", "ridículo", "perdedor", "humilha"];
    for (const line of [...all, ...CONSOLATION]) {
      expect(line.trim().length).toBeGreaterThan(10);
      for (const w of banned) expect(line.toLowerCase(), line).not.toContain(w);
    }
  });

  test("o veredito de uma vitória nomeia quem perdeu com uma frase de consolo", () => {
    const r = battle(DECK[1], DECK[2]);
    expect(r.winner).toBe("a");
    expect(r.verdict).toContain("@ana-bytes");
    const consolations = CONSOLATION.map((c) => c.replaceAll("{oponente}", "@ana-bytes"));
    expect(consolations.some((c) => r.verdict.includes(c))).toBe(true);
  });
});

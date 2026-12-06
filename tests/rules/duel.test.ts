import { describe, expect, test } from "vitest";
import { botHand, COUNTERS, duel, fighterOf, isHand, type DuelResult, type Hand } from "@/lib/rules/duel";
import { STAT_ORDER, type Stats } from "@/lib/types";
import { DECK, makeCard } from "../helpers/card";

const flat = (v: number): Stats => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const f = (login: string, type: Parameters<typeof makeCard>[1], stats: Stats) => fighterOf(makeCard(login, type, stats));
const view = (r: DuelResult) => ({
  score: r.score,
  winner: r.winner,
  rounds: r.rounds.map((x) => ({ aEff: x.aEff, bEff: x.bEff, winner: x.winner })),
});
const swap = (r: DuelResult) => ({
  score: { a: r.score.b, b: r.score.a },
  winner: r.winner === "a" ? "b" : r.winner === "b" ? "a" : "empate",
  rounds: r.rounds.map((x) => ({ aEff: x.bEff, bEff: x.aEff, winner: x.winner === "a" ? "b" : x.winner === "b" ? "a" : "empate" })),
});

describe("isHand", () => {
  test("aceita três stats diferentes e recusa repetidos, desconhecidos ou tamanho errado", () => {
    expect(isHand(["poder", "carisma", "sinergia"])).toBe(true);
    expect(isHand(["poder", "poder", "sinergia"])).toBe(false);
    expect(isHand(["poder", "carisma"])).toBe(false);
    expect(isHand(["poder", "carisma", "sinergia", "velocidade"])).toBe(false);
    expect(isHand(["poder", "carisma", "sorte"])).toBe(false);
    expect(isHand("poder,carisma,sinergia")).toBe(false);
  });
});

describe("COUNTERS", () => {
  test("é um anel: cada stat contra-ataca exatamente um outro e é contra-atacado por um", () => {
    const targets = STAT_ORDER.map((s) => COUNTERS[s]);
    expect(new Set(targets).size).toBe(6);
    for (const s of STAT_ORDER) expect(COUNTERS[s]).not.toBe(s);
    expect(COUNTERS.poder).toBe("carisma");
    expect(COUNTERS.velocidade).toBe("poder");
  });
});

describe("duel", () => {
  const hand: Hand = ["poder", "constancia", "velocidade"];

  test("três rodadas, cada uma com o stat da mão na ordem escolhida", () => {
    const r = duel(f("a", "neutro", flat(50)), ["poder", "sinergia", "carisma"], f("b", "neutro", flat(50)), hand);
    expect(r.rounds.map((x) => [x.a, x.b])).toEqual([["poder", "poder"], ["sinergia", "constancia"], ["carisma", "velocidade"]]);
  });

  test("contra-ataque multiplica por 1,2 o stat que vence o outro no anel", () => {
    const r = duel(f("a", "neutro", flat(50)), ["poder", "sinergia", "carisma"], f("b", "neutro", flat(50)), ["carisma", "poder", "constancia"]);
    expect(r.rounds[0].counter).toBe("a");
    expect(r.rounds[0].aEff).toBeCloseTo(60);
    expect(r.rounds[0].bEff).toBe(50);
  });

  test("vantagem de tipo multiplica por 1,15 em todas as rodadas", () => {
    const r = duel(f("m", "metal", flat(40)), hand, f("c", "corporativo", flat(40)), hand);
    expect(r.typeAdvantage).toBe("a");
    expect(r.rounds[0].aEff).toBeCloseTo(46);
    expect(r.rounds[0].bEff).toBe(40);
  });

  test("quem vence a rodada ganha embalo de 1,05 só na rodada seguinte", () => {
    const a = f("a", "neutro", { ...flat(50), poder: 80 });
    const r = duel(a, hand, f("b", "neutro", flat(50)), hand);
    expect(r.rounds[0].winner).toBe("a");
    expect(r.rounds[1].momentum).toBe("a");
    expect(r.rounds[1].aEff).toBeCloseTo(52.5);
    expect(r.rounds[2].momentum).toBe("a");
    expect(r.rounds[2].aEff).toBeCloseTo(52.5);
  });

  test("margem menor que 1 empata a rodada e não dá embalo", () => {
    const r = duel(f("a", "neutro", { ...flat(50), poder: 50.5 }), hand, f("b", "neutro", flat(50)), hand);
    expect(r.rounds[0].winner).toBe("empate");
    expect(r.rounds[1].momentum).toBeNull();
  });

  test("rodadas empatadas decidem pela soma dos valores efetivos", () => {
    const a = f("a", "neutro", { ...flat(50), poder: 90, constancia: 10, sinergia: 52.5 });
    const b = f("b", "neutro", { ...flat(50), poder: 60, constancia: 30 });
    const r = duel(a, ["poder", "constancia", "sinergia"], b, ["poder", "constancia", "sinergia"]);
    expect(r.score).toEqual({ a: 1, b: 1 });
    expect(r.decidedBy).toBe("soma");
    expect(r.winner).toBe("a");
  });

  test("rodadas e soma iguais decidem pelo XP", () => {
    const a = { ...f("a", "neutro", flat(99)), xp: 12_000 };
    const b = { ...f("b", "neutro", flat(99)), xp: 81_000 };
    const r = duel(a, ["poder", "constancia", "sinergia"], b, ["poder", "carisma", "velocidade"]);
    expect(r.score).toEqual({ a: 0, b: 0 });
    expect(r.decidedBy).toBe("xp");
    expect(r.winner).toBe("b");
    expect(r.verdict).toContain("desempate por XP");
  });

  test("tudo igual, inclusive o XP, é empate técnico", () => {
    const r = duel(f("a", "neutro", flat(99)), hand, f("b", "neutro", flat(99)), hand);
    expect(r.decidedBy).toBe("empate");
    expect(r.winner).toBe("empate");
  });

  test("rodada empatada diz os dois valores sem repetir os stats", () => {
    const r = duel(f("a", "neutro", flat(99)), ["poder", "constancia", "sinergia"], f("b", "neutro", flat(99)), ["poder", "carisma", "velocidade"]);
    const n = r.rounds[1].narration;
    expect(n).toContain("99 a 99");
    expect(n.toLowerCase()).not.toContain("constância");
  });

  test("trocar os lados espelha o resultado", () => {
    const [x, y] = [fighterOf(DECK[0]), fighterOf(DECK[3])];
    const h1: Hand = ["velocidade", "sinergia", "carisma"], h2: Hand = ["velocidade", "poder", "sinergia"];
    expect(swap(duel(x, h1, y, h2))).toEqual(view(duel(y, h2, x, h1)));
  });

  test("a narração cita o vencedor e o contra-ataque", () => {
    const r = duel(f("ana", "neutro", flat(50)), ["poder", "sinergia", "carisma"], f("bia", "neutro", flat(50)), ["carisma", "poder", "constancia"]);
    expect(r.rounds[0].narration).toContain("@ana");
    expect(r.rounds[0].narration.toLowerCase()).toContain("contra-ataque");
    expect(r.verdict).toContain("@ana");
  });
});

describe("botHand", () => {
  test("joga os três maiores stats, sempre na mesma ordem para o mesmo duelo", () => {
    const x = fighterOf(DECK[1]);
    const h = botHand(x, "duel-1");
    expect([...h].sort()).toEqual(["constancia", "sinergia", "velocidade"]);
    expect(botHand(x, "duel-1")).toEqual(h);
    const orders = new Set(Array.from({ length: 20 }, (_, i) => botHand(x, `duel-${i}`).join(",")));
    expect(orders.size).toBeGreaterThan(1);
    expect(isHand(h)).toBe(true);
  });
});

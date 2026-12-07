import { describe, expect, test } from "vitest";
import {
  codexSource,
  codexWhy,
  problemCopy,
  raritySource,
  rarityWhy,
  readFailure,
  readLines,
  stageIndex,
  stageSource,
  stageWhy,
  STAT_WHY,
  statSource,
  typeSource,
  typeWhy,
} from "@/lib/card/readout";
import { buildCard } from "@/lib/rules/card";
import { STAT_ORDER } from "@/lib/types";
import { NOW, exemploDevHistory, exemploDevSnapshot } from "../fixtures/snapshots/exemplo-dev";

const card = buildCard(exemploDevSnapshot, exemploDevHistory, NOW);
const pt = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

describe("statSource", () => {
  test("cada stat diz de onde vem o número, com o valor bruto", () => {
    expect(STAT_ORDER.map((s) => statSource(s, card.raw))).toEqual([
      "120 estrelas",
      "140 dias ativos em 365",
      "620 commits em 365 dias",
      "45 PRs, 30 reviews e 12 issues em 365 dias",
      "6 linguagens",
      "85 seguidores",
    ]);
  });

  test("singular e milhar em pt-BR", () => {
    expect(statSource("poder", { ...card.raw, S: 1 })).toBe("1 estrela");
    expect(statSource("carisma", { ...card.raw, F: 25564 })).toBe("25.564 seguidores");
  });

  test("toda explicação diz quanto vale 99", () => {
    for (const s of STAT_ORDER) expect(STAT_WHY[s]).toMatch(/valem 99/);
  });
});

describe("linhas da carta", () => {
  test("raridade mostra estrelas, contribuições de 90 dias e os cortes", () => {
    expect(raritySource(card)).toBe("120 estrelas, 180 contribuições em 90 dias");
    expect(rarityWhy(card)).toBe(
      `${pt(card.rarity.score)} pontos: estrelas valem 60% e contribuições dos últimos 90 dias, 40%. Rara a partir de 60, lendária a partir de 85`,
    );
  });

  test("raridade explica o piso por estrelas e o que falta para lendária", () => {
    expect(rarityWhy({ ...card, rarity: { tier: "rara", score: 40 } })).toMatch(/Com 1\.000 estrelas, a carta é no mínimo rara$/);
    expect(rarityWhy({ ...card, rarity: { tier: "rara", score: 90 } })).toMatch(/Lendária exige 1\.000 estrelas e 30 contribuições em 90 dias$/);
  });

  test("tipo vem da espécie de maior nível e mostra o ciclo", () => {
    expect(typeSource(card)).toBe("vem de Rust");
    expect(typeWhy(card)).toBe("O tipo vem da linguagem de maior nível no Codex. Na batalha, metal vence corporativo e perde para lambda");
    expect(typeSource({ ...card, codex: [] })).toBe("nenhuma linguagem");
    expect(typeWhy({ ...card, type: "neutro" })).toMatch(/neutra/);
  });

  test("estágio diz quanto falta para o próximo", () => {
    expect(card.evolution.stage).toBe("kilobyte");
    expect(stageIndex(card)).toBe(2);
    expect(stageSource(card)).toBe(`${pt(card.evolution.xp)} de 10.000 xp para megabyte`);
    expect(stageSource({ ...card, evolution: { xp: 80000, stage: "terabyte", nextStageXp: null } })).toBe("80.000 xp, estágio máximo");
    expect(stageWhy(false)).not.toMatch(/abaixo do real/);
    expect(stageWhy(true)).toMatch(/abaixo do real$/);
  });

  test("codex conta repositórios por espécie", () => {
    const rust = card.codex[0];
    expect(codexSource(rust)).toBe("2 repositórios");
    expect(codexSource({ ...rust, repos: 1 })).toBe("1 repositório");
    expect(codexWhy(rust)).toBe("Rust é a principal ou tem 20% do código em 2 repositórios. O nível sobe quando esse número dobra");
    expect(codexWhy({ ...rust, id: null, name: "Zzz" })).toMatch(/Zzz não está no catálogo/);
  });
});

describe("leitura do perfil", () => {
  test("cada etapa mostra o que foi lido", () => {
    expect(readLines({ ok: true, name: "Exemplo Dev", since: 2018, raw: card.raw, past: [2024, 2025] })).toEqual({
      perfil: "Exemplo Dev, desde 2018, 85 seguidores",
      repositorios: "7 públicos, 120 estrelas, 6 linguagens",
      contribuicoes: "620 commits e 140 dias ativos em 365 dias",
      anteriores: "2024 a 2025",
    });
  });

  test("sem nome e com um ano ou nenhum antes do atual", () => {
    const one = readLines({ ok: true, name: null, since: 2025, raw: { ...card.raw, F: 1 }, past: [2025] });
    expect(one.perfil).toBe("desde 2025, 1 seguidor");
    expect(one.anteriores).toBe("2025");
    expect(readLines({ ok: true, name: null, since: 2026, raw: card.raw, past: [] }).anteriores).toBe("nenhum");
  });

  test("falha aparece na primeira etapa", () => {
    expect(readFailure("ORG_NOT_SUPPORTED")).toBe("organização");
    expect(readFailure("USER_NOT_FOUND")).toBe("não encontrado");
    expect(readFailure("NO_TOKEN")).toBe("sem resposta");
  });
});

describe("problemCopy", () => {
  test("cada erro tem título e próximo passo", () => {
    expect(problemCopy("ORG_NOT_SUPPORTED", "github")).toEqual(["@github é uma organização", "Só pessoas têm carta"]);
    expect(problemCopy("USER_NOT_FOUND", "fulano")).toEqual(["@fulano não existe no GitHub", "Confira o login"]);
    expect(problemCopy("RATE_LIMITED", "x", "2026-12-07T15:04:00Z")).toEqual(["Limite do GitHub atingido", "Tente depois das 15:04 (UTC)"]);
    expect(problemCopy("RATE_LIMITED", "x")).toEqual(["Limite do GitHub atingido", "Tente mais tarde"]);
    expect(problemCopy("UPSTREAM", "x")).toEqual(["GitHub indisponível", "Tente mais tarde"]);
    expect(problemCopy("BAD_TOKEN", "x")).toEqual(["Sem acesso ao GitHub", "GITHUB_TOKEN recusado"]);
    expect(problemCopy("NO_TOKEN", "x")).toEqual(["Sem acesso ao GitHub", "GITHUB_TOKEN ausente no servidor"]);
    expect(problemCopy("INVALID_LOGIN", "x")).toEqual(["Login inválido", "Letras, números e hífen simples, até 39 caracteres"]);
  });
});

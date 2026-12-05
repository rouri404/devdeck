import { describe, expect, test } from "vitest";
import { buildCard } from "@/lib/rules/card";
import { serialOf } from "@/lib/rules/serial";
import { RULES_VERSION } from "@/lib/rules/version";
import { NOW, exemploDevHistory, exemploDevSnapshot } from "../fixtures/snapshots/exemplo-dev";
import { makeSnapshot } from "../helpers/snapshot";

describe("serialOf", () => {
  test("é # seguido de 4 hexadecimais maiúsculos e estável", () => {
    expect(serialOf(1)).toMatch(/^#[0-9A-F]{4}$/);
    expect(serialOf(4242)).toBe(serialOf(4242));
    expect(serialOf(4242)).not.toBe(serialOf(4243));
  });
});

describe("buildCard", () => {
  const card = buildCard(exemploDevSnapshot, exemploDevHistory, NOW);

  test("@exemplo-dev bate com o exemplo trabalhado", () => {
    expect(card.stats).toEqual({ poder: 52, constancia: 55, velocidade: 84, sinergia: 70, versatilidade: 50, carisma: 48 });
    expect(card.ovr).toBe(61);
    expect(card.rarity.tier).toBe("rara");
    expect(card.type).toBe("metal");
    expect(card.rulesVersion).toBe(RULES_VERSION);
  });

  test("mostra as 3 espécies de maior nível e guarda as métricas brutas", () => {
    expect(card.codex.map((e) => e.name)).toEqual(["Rust", "Go", "Python"]);
    expect(card.raw).toMatchObject({ S: 120, AD365: 140, A90: 180, C365: 620, PR365: 45, REV365: 30, ISS365: 12, F: 85, L: 6, Y: 8 });
  });

  test("XP soma os anos passados, o corrente e o tempo de conta", () => {
    // 2024: 400+100+30+10+20 = 560; 2025: 500+150+60+16+10 = 736; 2026: 580+200+84+22+10 = 896; Y=8 → 800
    expect(card.evolution).toEqual({ xp: 2992, stage: "kilobyte", nextStageXp: 10000 });
  });

  test("é determinístico e a série sobrevive à troca de login", () => {
    expect(buildCard(exemploDevSnapshot, exemploDevHistory, NOW)).toEqual(card);
    const renamed = buildCard({ ...exemploDevSnapshot, login: "novo-nome" }, exemploDevHistory, NOW);
    expect(renamed.serial).toBe(card.serial);
  });

  test("flags: dados parciais passam adiante, stale é falso, badges vazio", () => {
    expect(card.flags).toEqual({ emptyProfile: false, partialData: false, stale: false });
    expect(buildCard({ ...exemploDevSnapshot, partialData: true }, null, NOW).flags.partialData).toBe(true);
    expect(card.badges).toEqual([]);
  });

  test("perfil vazio vira card em branco", () => {
    const empty = buildCard(makeSnapshot({ createdAt: "2026-11-01T00:00:00Z" }), null, NOW);
    expect(empty.flags.emptyProfile).toBe(true);
    expect(Object.values(empty.stats).every((v) => v === 0)).toBe(true);
    expect(empty.ovr).toBe(0);
    expect(empty.evolution.stage).toBe("bit");
    expect(empty.type).toBe("neutro");
    expect(empty.codex).toEqual([]);
  });
});

describe("perfil vazio antigo", () => {
  test("conta de 2014 com 40 seguidores e nada público sai em bit com stats zerados", () => {
    const card = buildCard(makeSnapshot({ createdAt: "2014-01-01T00:00:00Z", followers: 40 }), null, NOW);
    expect(card.flags.emptyProfile).toBe(true);
    expect(Object.values(card.stats).every((v) => v === 0)).toBe(true);
    expect(card.ovr).toBe(0);
    expect(card.evolution).toEqual({ xp: 0, stage: "bit", nextStageXp: 500 });
  });
});

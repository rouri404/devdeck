import { describe, expect, test } from "vitest";
import { GithubError } from "@/lib/github/errors";
import { buildHistoryQuery } from "@/lib/github/queries";
import { toHistory, toSnapshot } from "@/lib/github/normalize";
import { buildCard } from "@/lib/rules/card";
import { NOW, exemploDevHistory, exemploDevSnapshot } from "../fixtures/snapshots/exemplo-dev";
import q1 from "../fixtures/github/exemplo-dev.q1.json";
import q2 from "../fixtures/github/exemplo-dev.q2.json";
import org from "../fixtures/github/org.q1.json";
import notFound from "../fixtures/github/not-found.q1.json";
import empty from "../fixtures/github/empty.q1.json";

function keysDeep(v: unknown, out = new Set<string>()): Set<string> {
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { out.add(k); keysDeep(x, out); }
  return out;
}

describe("toSnapshot", () => {
  test("contrato: a resposta de @exemplo-dev vira o snapshot do exemplo trabalhado", () => {
    expect(toSnapshot(q1, [], NOW)).toEqual(exemploDevSnapshot);
  });

  test("o card derivado da resposta tem OVR 61", () => {
    expect(buildCard(toSnapshot(q1, [], NOW), toHistory(q2, NOW), NOW).ovr).toBe(61);
  });

  test("não guarda e-mail, localização, empresa nem bio", () => {
    const keys = keysDeep(toSnapshot(q1, [], NOW));
    for (const k of ["email", "location", "company", "bio"]) expect(keys.has(k), k).toBe(false);
  });

  test("organização e usuário inexistente viram erros próprios", () => {
    expect(() => toSnapshot(org, [], NOW)).toThrow(expect.objectContaining({ code: "ORG_NOT_SUPPORTED" }));
    expect(() => toSnapshot(notFound, [], NOW)).toThrow(expect.objectContaining({ code: "USER_NOT_FOUND" }));
    expect(() => toSnapshot(org, [], NOW)).toThrow(GithubError);
  });

  test("perfil vazio é um snapshot válido", () => {
    const s = toSnapshot(empty, [], NOW);
    expect(s.repos).toEqual([]);
    expect(s.partialData).toBe(false);
    expect(buildCard(s, null, NOW).flags.emptyProfile).toBe(true);
  });
});

describe("toHistory", () => {
  test("lê um alias por ano", () => {
    expect(toHistory(q2, NOW)).toEqual(exemploDevHistory);
  });
});

describe("buildHistoryQuery", () => {
  test("um alias por ano, cobrindo o ano UTC inteiro", () => {
    const q = buildHistoryQuery([2019, 2024]);
    expect(q).toContain('y2019: contributionsCollection(from: "2019-01-01T00:00:00Z", to: "2019-12-31T23:59:59Z")');
    expect(q).toContain("y2024:");
  });
  test("recusa anos que não são inteiros", () => {
    expect(() => buildHistoryQuery([2019.5])).toThrow();
    expect(() => buildHistoryQuery([Number.NaN])).toThrow();
  });
});

describe("Q1 só pública", () => {
  test("a consulta de repositórios pede só repositórios públicos", async () => {
    const { Q1_CARD_VOLATILE, Q1B_REPOS_PAGE } = await import("@/lib/github/queries");
    for (const q of [Q1_CARD_VOLATILE, Q1B_REPOS_PAGE]) expect(q).toContain("privacy: PUBLIC");
  });
});

describe("resposta parcial do GitHub", () => {
  test("errors com lastYear nulo vira UPSTREAM", () => {
    const broken = structuredClone(q1) as { data: { user: Record<string, unknown> }; errors?: unknown[] };
    broken.data.user.lastYear = null;
    broken.errors = [{ type: "TIMEOUT", path: ["user", "lastYear"], message: "timeout" }];
    expect(() => toSnapshot(broken, [], NOW)).toThrow(expect.objectContaining({ code: "UPSTREAM" }));
  });
});

import { describe, expect, test } from "vitest";
import { matchError } from "@/lib/api/match-errors";

describe("matchError", () => {
  test.each([
    ["QUOTA", 429, "Limite de 20 lutas por dia"],
    ["NOT_FOUND", 404, "Luta não encontrada"],
    ["FECHADA", 409, "Mesa fechada"],
    ["PROPRIA", 409, "A mesa é sua"],
    ["CHEIA", 409, "Mesa cheia"],
    ["FORA", 409, "Fora da vez"],
    ["NAO_E_JOGADOR", 403, "Você não está nessa luta"],
    ["CARTA", 400, "Carta inválida"],
    ["JA_JOGOU", 409, "Você já jogou nesta rodada"],
    ["ATRASADA", 409, "A rodada já virou"],
    ["OCUPADO", 503, "Tente de novo"],
    ["LOGIN", 401, "Entre para lutar"],
  ] as const)("%s", (code, status, message) => {
    const e = matchError(code);
    expect(e.status).toBe(status);
    expect(e.body).toEqual({ error: { code, message } });
  });
});

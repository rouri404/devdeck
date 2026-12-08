import type { MatchError } from "@/lib/match/service";

const TABLE: Record<MatchError | "LOGIN", [number, string]> = {
  QUOTA: [429, "Limite de 20 lutas por dia"],
  NOT_FOUND: [404, "Luta não encontrada"],
  FECHADA: [409, "Mesa fechada"],
  PROPRIA: [409, "A mesa é sua"],
  CHEIA: [409, "Mesa cheia"],
  FORA: [409, "Fora da vez"],
  NAO_E_JOGADOR: [403, "Você não está nessa luta"],
  CARTA: [400, "Carta inválida"],
  JA_JOGOU: [409, "Você já jogou nesta rodada"],
  ATRASADA: [409, "A rodada já virou"],
  OCUPADO: [503, "Tente de novo"],
  LOGIN: [401, "Entre para lutar"],
};

export function matchError(code: MatchError | "LOGIN") {
  const [status, message] = TABLE[code];
  return { status, body: { error: { code, message } } };
}

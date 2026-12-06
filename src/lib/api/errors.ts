import type { LoadErrorCode } from "@/lib/card/service";

export interface ApiError {
  status: number;
  headers: Record<string, string>;
  body: { error: { code: string; message: string } };
}

export function apiError(code: LoadErrorCode, login: string, resetAt?: string, now = new Date()): ApiError {
  const make = (status: number, publicCode: string, message: string, headers: Record<string, string> = {}): ApiError => ({
    status,
    headers,
    body: { error: { code: publicCode, message } },
  });
  switch (code) {
    case "INVALID_LOGIN":
      return make(400, "INVALID_LOGIN", "Esse não parece um usuário do GitHub");
    case "USER_NOT_FOUND":
      return make(404, "USER_NOT_FOUND", `Não encontramos @${login} no GitHub`);
    case "ORG_NOT_SUPPORTED":
      return make(422, "ORG_NOT_SUPPORTED", `@${login} é uma organização, e organizações ainda não têm carta`);
    case "RATE_LIMITED": {
      const wait = resetAt ? Math.max(1, Math.ceil((new Date(resetAt).getTime() - now.getTime()) / 1000)) : 300;
      return make(503, "UPSTREAM_BUDGET_EXHAUSTED", "O GitHub limitou as consultas por agora. Tente de novo mais tarde", {
        "Retry-After": String(wait),
      });
    }
    default:
      return make(502, "UPSTREAM_ERROR", "Não foi possível falar com o GitHub agora");
  }
}

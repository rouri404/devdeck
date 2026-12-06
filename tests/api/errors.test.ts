import { describe, expect, test } from "vitest";
import { apiError } from "@/lib/api/errors";

describe("apiError", () => {
  test.each([
    ["INVALID_LOGIN", 400, "INVALID_LOGIN"],
    ["USER_NOT_FOUND", 404, "USER_NOT_FOUND"],
    ["ORG_NOT_SUPPORTED", 422, "ORG_NOT_SUPPORTED"],
    ["RATE_LIMITED", 503, "UPSTREAM_BUDGET_EXHAUSTED"],
    ["UPSTREAM", 502, "UPSTREAM_ERROR"],
    ["BAD_TOKEN", 502, "UPSTREAM_ERROR"],
    ["NO_TOKEN", 502, "UPSTREAM_ERROR"],
  ] as const)("%s vira HTTP %i com código %s", (code, status, publicCode) => {
    const e = apiError(code, "fulano");
    expect(e.status).toBe(status);
    expect(e.body.error.code).toBe(publicCode);
    expect(e.body.error.message.length).toBeGreaterThan(10);
  });

  test("a mensagem cita o login quando faz sentido", () => {
    expect(apiError("USER_NOT_FOUND", "fulano").body.error.message).toBe("Não encontramos @fulano no GitHub");
  });

  test("limite do GitHub manda Retry-After em segundos até resetAt", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    expect(apiError("RATE_LIMITED", "x", "2026-12-06T12:10:00Z", now).headers["Retry-After"]).toBe("600");
    expect(apiError("RATE_LIMITED", "x", undefined, now).headers["Retry-After"]).toBe("300");
  });
});

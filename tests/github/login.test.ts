import { describe, expect, test } from "vitest";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

describe("login", () => {
  test("normaliza espaços, @ e maiúsculas", () => {
    expect(normalizeLogin("  @Exemplo-Dev ")).toBe("exemplo-dev");
  });
  test("aceita logins válidos", () => {
    for (const l of ["a", "exemplo-dev", "a1-b2", "x".repeat(39)]) expect(isValidLogin(l), l).toBe(true);
  });
  test("recusa logins inválidos", () => {
    for (const l of ["", "exemplo--dev", "-x", "x-", "a".repeat(40), "ex mplo", "exemplo_dev", "../etc"]) expect(isValidLogin(l), l).toBe(false);
  });
});

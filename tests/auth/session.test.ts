import { describe, expect, test } from "vitest";
import { readSession, safeReturnTo, sealSession } from "@/lib/auth/session";

const SECRET = "x".repeat(40);
const user = { login: "octocat", id: 583231, name: "The Octocat", avatarUrl: "https://avatars.githubusercontent.com/u/583231" };
const now = new Date("2026-12-06T12:00:00Z");

describe("sessão assinada", () => {
  test("lê de volta o que foi selado", () => {
    expect(readSession(sealSession(user, SECRET, now), SECRET, now)).toEqual(user);
  });

  test("recusa cookie adulterado, com outro segredo ou malformado", () => {
    const v = sealSession(user, SECRET, now);
    const [body, sig] = v.split(".");
    const forged = Buffer.from(JSON.stringify({ ...user, login: "admin", exp: now.getTime() + 1e9 })).toString("base64url");
    expect(readSession(`${forged}.${sig}`, SECRET, now)).toBeNull();
    expect(readSession(`${body}.${sig.slice(0, -2)}aa`, SECRET, now)).toBeNull();
    expect(readSession(v, "y".repeat(40), now)).toBeNull();
    expect(readSession("lixo", SECRET, now)).toBeNull();
    expect(readSession(undefined, SECRET, now)).toBeNull();
  });

  test("expira em 30 dias", () => {
    const v = sealSession(user, SECRET, now);
    expect(readSession(v, SECRET, new Date(now.getTime() + 29 * 864e5))).toEqual(user);
    expect(readSession(v, SECRET, new Date(now.getTime() + 31 * 864e5))).toBeNull();
  });

  test("segredo curto demais não sela nem lê", () => {
    expect(() => sealSession(user, "curto", now)).toThrow();
    expect(readSession(sealSession(user, SECRET, now), "curto", now)).toBeNull();
  });
});

describe("safeReturnTo", () => {
  test("só aceita caminhos internos", () => {
    expect(safeReturnTo("/battle")).toBe("/battle");
    expect(safeReturnTo("/duel/abc?x=1")).toBe("/duel/abc?x=1");
    expect(safeReturnTo("//evil.com")).toBe("/battle");
    expect(safeReturnTo("https://evil.com")).toBe("/battle");
    expect(safeReturnTo("/\\evil.com")).toBe("/battle");
    expect(safeReturnTo(null)).toBe("/battle");
  });
});

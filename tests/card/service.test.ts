import { describe, expect, test, vi } from "vitest";
import { GithubError } from "@/lib/github/errors";
import type { GithubClient } from "@/lib/github/client";
import { cacheClassOf, loadHistory, loadSnapshot } from "@/lib/card/service";
import { NOW, exemploDevHistory, exemploDevSnapshot } from "../fixtures/snapshots/exemplo-dev";

const client = (over: Partial<GithubClient>): GithubClient => ({
  fetchSnapshot: vi.fn(async () => exemploDevSnapshot),
  fetchHistory: vi.fn(async () => exemploDevHistory),
  ...over,
});

describe("loadSnapshot", () => {
  test("devolve o snapshot quando dá certo", async () => {
    expect(await loadSnapshot(client({}), "exemplo-dev", NOW)).toEqual({ ok: true, snapshot: exemploDevSnapshot });
  });
  test("transforma GithubError em resultado com código e resetAt", async () => {
    const c = client({ fetchSnapshot: vi.fn(async () => { throw new GithubError("RATE_LIMITED", "x", "2026-12-05T13:00:00.000Z"); }) });
    expect(await loadSnapshot(c, "exemplo-dev", NOW)).toEqual({ ok: false, code: "RATE_LIMITED", resetAt: "2026-12-05T13:00:00.000Z" });
  });
  test("erro desconhecido vira UPSTREAM, sem vazar a mensagem", async () => {
    const c = client({ fetchSnapshot: vi.fn(async () => { throw new Error("segredo ghp_x"); }) });
    expect(await loadSnapshot(c, "exemplo-dev", NOW)).toEqual({ ok: false, code: "UPSTREAM" });
  });
  test("sem token configurado vira NO_TOKEN sem chamar o GitHub", async () => {
    expect(await loadSnapshot(null, "exemplo-dev", NOW)).toEqual({ ok: false, code: "NO_TOKEN" });
  });
});

describe("loadHistory", () => {
  test("falha no histórico não derruba o card: devolve null", async () => {
    const c = client({ fetchHistory: vi.fn(async () => { throw new GithubError("UPSTREAM", "x"); }) });
    expect(await loadHistory(c, "exemplo-dev", [2025], NOW)).toBeNull();
  });
});

describe("cacheClassOf", () => {
  test("sucesso fica 6 h fresco e expira em 7 dias", () => {
    expect(cacheClassOf({ ok: true, snapshot: exemploDevSnapshot })).toBe("snapshot");
  });
  test("login inexistente e organização ficam 1 h (cache negativo)", () => {
    expect(cacheClassOf({ ok: false, code: "USER_NOT_FOUND" })).toBe("negative");
    expect(cacheClassOf({ ok: false, code: "ORG_NOT_SUPPORTED" })).toBe("negative");
  });
  test("falhas transitórias quase não ficam em cache", () => {
    for (const code of ["RATE_LIMITED", "UPSTREAM", "BAD_TOKEN", "NO_TOKEN", "INVALID_LOGIN"] as const)
      expect(cacheClassOf({ ok: false, code }), code).toBe("transient");
  });
});

import { describe, expect, test } from "vitest";
import { authorizeUrl, devLoginEnabled, exchangeCode, oauthConfig } from "@/lib/auth/github-oauth";

const cfg = { clientId: "cid", clientSecret: "csecret", secret: "s".repeat(32) };

describe("oauthConfig", () => {
  test("exige id, segredo do app e AUTH_SECRET com 32+ caracteres", () => {
    expect(oauthConfig({ GITHUB_CLIENT_ID: "a", GITHUB_CLIENT_SECRET: "b", AUTH_SECRET: "s".repeat(32) })).not.toBeNull();
    expect(oauthConfig({ GITHUB_CLIENT_ID: "a", GITHUB_CLIENT_SECRET: "b", AUTH_SECRET: "curto" })).toBeNull();
    expect(oauthConfig({ GITHUB_CLIENT_ID: "a" })).toBeNull();
  });

  test("login de desenvolvimento nunca liga em produção", () => {
    const base = { DEV_LOGIN: "1", AUTH_SECRET: "s".repeat(32) };
    expect(devLoginEnabled({ ...base, NODE_ENV: "development" })).toBe(true);
    expect(devLoginEnabled({ ...base, NODE_ENV: "production" })).toBe(false);
    expect(devLoginEnabled({ NODE_ENV: "development", AUTH_SECRET: "s".repeat(32) })).toBe(false);
  });
});

describe("authorizeUrl", () => {
  test("pede só dados públicos e leva o state", () => {
    const u = new URL(authorizeUrl(cfg, "http://localhost:3000/auth/callback", "st4te"));
    expect(u.origin + u.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(u.searchParams.get("scope")).toBe("");
    expect(u.searchParams.get("state")).toBe("st4te");
    expect(u.searchParams.get("client_id")).toBe("cid");
  });
});

describe("exchangeCode", () => {
  test("troca o código pelo token e devolve o usuário", async () => {
    const seen: string[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      seen.push(url);
      if (url.includes("access_token")) {
        expect(JSON.parse(String(init.body))).toMatchObject({ client_id: "cid", client_secret: "csecret", code: "c0de" });
        return new Response(JSON.stringify({ access_token: "gho_x" }));
      }
      expect((init.headers as Record<string, string>).Authorization).toBe("Bearer gho_x");
      return new Response(JSON.stringify({ login: "octocat", id: 1, name: "Octo", avatar_url: "https://a/1" }));
    }) as unknown as typeof fetch;
    expect(await exchangeCode(cfg, "c0de", "http://x/cb", fake)).toEqual({ login: "octocat", id: 1, name: "Octo", avatarUrl: "https://a/1" });
    expect(seen).toHaveLength(2);
  });

  test("código recusado vira erro", async () => {
    const fake = (async () => new Response(JSON.stringify({ error: "bad_verification_code" }))) as unknown as typeof fetch;
    await expect(exchangeCode(cfg, "x", "http://x/cb", fake)).rejects.toThrow("bad_verification_code");
  });
});

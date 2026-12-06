import type { SessionUser } from "./session";

export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  secret: string;
}

type Env = Record<string, string | undefined>;

export function oauthConfig(env: Env = process.env): OAuthConfig | null {
  const { GITHUB_CLIENT_ID: clientId, GITHUB_CLIENT_SECRET: clientSecret, AUTH_SECRET: secret } = env;
  return clientId && clientSecret && secret && secret.length >= 32 ? { clientId, clientSecret, secret } : null;
}

export function devLoginEnabled(env: Env = process.env): boolean {
  return env.NODE_ENV !== "production" && env.DEV_LOGIN === "1" && !!env.AUTH_SECRET && env.AUTH_SECRET.length >= 32;
}

export function authorizeUrl(cfg: OAuthConfig, redirectUri: string, state: string): string {
  const q = new URLSearchParams({ client_id: cfg.clientId, redirect_uri: redirectUri, state, scope: "", allow_signup: "true" });
  return `https://github.com/login/oauth/authorize?${q}`;
}

export async function exchangeCode(cfg: OAuthConfig, code: string, redirectUri: string, fetcher: typeof fetch = fetch): Promise<SessionUser> {
  const tokenRes = await fetcher("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: cfg.clientId, client_secret: cfg.clientSecret, code, redirect_uri: redirectUri }),
    cache: "no-store",
  });
  const token = (await tokenRes.json()) as { access_token?: string; error?: string };
  if (!token.access_token) throw new Error(token.error ?? "sem access_token");
  const userRes = await fetcher("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/vnd.github+json", "User-Agent": "devdeck" },
    cache: "no-store",
  });
  if (!userRes.ok) throw new Error(`GitHub /user respondeu ${userRes.status}`);
  const u = (await userRes.json()) as { login: string; id: number; name: string | null; avatar_url: string };
  return { login: u.login, id: u.id, name: u.name, avatarUrl: u.avatar_url };
}

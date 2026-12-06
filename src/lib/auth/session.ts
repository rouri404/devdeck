import { createHmac, timingSafeEqual } from "node:crypto";

export interface SessionUser {
  login: string;
  id: number;
  name: string | null;
  avatarUrl: string;
}

export const SESSION_COOKIE = "dd_session";
export const SESSION_MAX_AGE = 30 * 24 * 3600;
const MIN_SECRET = 32;

const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

export function sealSession(user: SessionUser, secret: string, now = new Date()): string {
  if (secret.length < MIN_SECRET) throw new Error("AUTH_SECRET precisa de pelo menos 32 caracteres");
  const body = Buffer.from(JSON.stringify({ ...user, exp: now.getTime() + SESSION_MAX_AGE * 1000 })).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function readSession(value: string | undefined, secret: string | undefined, now = new Date()): SessionUser | null {
  if (!value || !secret || secret.length < MIN_SECRET) return null;
  const [body, sig, extra] = value.split(".");
  if (!body || !sig || extra !== undefined) return null;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof data.exp !== "number" || data.exp <= now.getTime() || typeof data.login !== "string") return null;
    return { login: data.login, id: data.id, name: data.name ?? null, avatarUrl: data.avatarUrl ?? "" };
  } catch {
    return null;
  }
}

export function safeReturnTo(raw: string | null | undefined, fallback = "/battle"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  return raw;
}

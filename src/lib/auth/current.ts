import { io } from "next/cache";
import { cookies } from "next/headers";
import { readSession, SESSION_COOKIE, type SessionUser } from "./session";
import { devLoginEnabled, oauthConfig } from "./github-oauth";

export async function currentUser(): Promise<SessionUser | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  await io();
  return readSession(value, process.env.AUTH_SECRET);
}

export const loginAvailable = () => oauthConfig() !== null || devLoginEnabled();

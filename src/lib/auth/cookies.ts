import type { NextRequest, NextResponse } from "next/server";
import { originOf } from "@/lib/http/origin";
import { sealSession, SESSION_COOKIE, SESSION_MAX_AGE, type SessionUser } from "./session";

export const STATE_COOKIE = "dd_oauth";

export const appOrigin = (req: NextRequest) => originOf(req);
export const callbackUrl = (req: NextRequest) => `${appOrigin(req)}/auth/callback`;
const secure = (req: NextRequest) => appOrigin(req).startsWith("https://");

export function setSession(res: NextResponse, req: NextRequest, user: SessionUser, secret: string) {
  res.cookies.set(SESSION_COOKIE, sealSession(user, secret), { httpOnly: true, sameSite: "lax", secure: secure(req), path: "/", maxAge: SESSION_MAX_AGE });
}

export function setState(res: NextResponse, req: NextRequest, value: string) {
  res.cookies.set(STATE_COOKIE, value, { httpOnly: true, sameSite: "lax", secure: secure(req), path: "/auth", maxAge: 600 });
}

import { NextResponse, type NextRequest } from "next/server";
import { duelExists } from "@/lib/duel/service";
import { duelDeps } from "@/lib/duel/deps";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { devLoginEnabled, oauthConfig } from "@/lib/auth/github-oauth";

export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/me" || req.nextUrl.pathname.startsWith("/me/")) {
    if (req.cookies.has(SESSION_COOKIE) || (!oauthConfig() && !devLoginEnabled())) return NextResponse.next();
    const next = req.nextUrl.pathname + req.nextUrl.search;
    return NextResponse.redirect(new URL(`/auth/github?next=${encodeURIComponent(next)}`, req.url));
  }
  const id = decodeURIComponent(req.nextUrl.pathname.split("/")[2] ?? "");
  const exists = await duelExists(duelDeps(), id).catch(() => true);
  return exists ? NextResponse.next() : NextResponse.rewrite(new URL("/_duelo-inexistente", req.url));
}

export const config = { matcher: ["/duel/:id", "/me", "/me/:path*"] };

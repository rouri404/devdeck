import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, devLoginEnabled, oauthConfig } from "@/lib/auth/github-oauth";
import { appOrigin, callbackUrl, setState } from "@/lib/auth/cookies";
import { safeReturnTo } from "@/lib/auth/session";

export function GET(req: NextRequest) {
  const next = safeReturnTo(req.nextUrl.searchParams.get("next"));
  const cfg = oauthConfig();
  if (!cfg) {
    const fallback = devLoginEnabled() ? `/auth/dev?next=${encodeURIComponent(next)}` : `${next}${next.includes("?") ? "&" : "?"}login=indisponivel`;
    return NextResponse.redirect(new URL(fallback, appOrigin(req)), 303);
  }
  const state = randomBytes(16).toString("base64url");
  const res = NextResponse.redirect(authorizeUrl(cfg, callbackUrl(req), state), 303);
  setState(res, req, `${state}|${next}`);
  return res;
}

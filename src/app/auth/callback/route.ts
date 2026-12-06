import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, oauthConfig } from "@/lib/auth/github-oauth";
import { appOrigin, callbackUrl, setSession, STATE_COOKIE } from "@/lib/auth/cookies";
import { safeReturnTo } from "@/lib/auth/session";

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req: NextRequest) {
  const cfg = oauthConfig();
  const [state = "", rawNext] = (req.cookies.get(STATE_COOKIE)?.value ?? "").split("|");
  const next = safeReturnTo(rawNext);
  const fail = (why: string) => {
    const res = NextResponse.redirect(new URL(`${next}${next.includes("?") ? "&" : "?"}login=${why}`, appOrigin(req)), 303);
    res.cookies.delete({ name: STATE_COOKIE, path: "/auth" });
    return res;
  };
  const code = req.nextUrl.searchParams.get("code");
  const given = req.nextUrl.searchParams.get("state") ?? "";
  if (!cfg) return fail("indisponivel");
  if (!code || !state || !sameText(state, given)) return fail("falhou");
  try {
    const user = await exchangeCode(cfg, code, callbackUrl(req));
    const res = NextResponse.redirect(new URL(next, appOrigin(req)), 303);
    res.cookies.delete({ name: STATE_COOKIE, path: "/auth" });
    setSession(res, req, user, cfg.secret);
    return res;
  } catch {
    return fail("falhou");
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { devLoginEnabled } from "@/lib/auth/github-oauth";
import { appOrigin, setSession } from "@/lib/auth/cookies";
import { safeReturnTo } from "@/lib/auth/session";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { loadCard } from "@/lib/card/data";

export async function GET(req: NextRequest) {
  if (!devLoginEnabled()) return new NextResponse("Not found", { status: 404 });
  const next = safeReturnTo(req.nextUrl.searchParams.get("next"));
  const login = normalizeLogin(req.nextUrl.searchParams.get("login") ?? "");
  if (!isValidLogin(login)) {
    const html = `<!doctype html><meta charset="utf-8"><title>Login de desenvolvimento</title>
<body style="font:16px system-ui;background:#0f0f11;color:#f0eee8;display:grid;place-items:center;min-height:100vh;margin:0">
<form style="display:grid;gap:12px;width:320px"><h1 style="font-size:20px;margin:0">Login de desenvolvimento</h1>
<p style="margin:0;color:#a9a7a0">Só existe fora de produção, com DEV_LOGIN=1</p>
<input name="login" placeholder="usuário do GitHub" required style="height:40px;padding:0 12px;border-radius:8px;border:1px solid #333;background:#161618;color:inherit">
<input type="hidden" name="next" value="${next.replace(/"/g, "&quot;")}">
<button style="height:40px;border-radius:8px;border:0;background:#efe5cf;color:#16140f;font:inherit">Entrar</button></form></body>`;
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
  const r = await loadCard(login);
  const user = r.ok
    ? { login: r.card.login, id: 0, name: r.card.name, avatarUrl: r.card.avatarUrl }
    : { login, id: 0, name: null, avatarUrl: "" };
  const res = NextResponse.redirect(new URL(next, appOrigin(req)), 303);
  setSession(res, req, user, process.env.AUTH_SECRET!);
  return res;
}

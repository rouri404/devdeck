import { NextResponse, type NextRequest } from "next/server";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export function GET(req: NextRequest) {
  const login = normalizeLogin(req.nextUrl.searchParams.get("login") ?? "");
  const target = isValidLogin(login) ? `/u/${login}` : "/#gerar";
  return NextResponse.redirect(new URL(target, req.nextUrl.origin), 303);
}

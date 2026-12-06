import { NextResponse, type NextRequest } from "next/server";
import { originOf } from "@/lib/http/origin";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export function GET(req: NextRequest) {
  const login = normalizeLogin(req.nextUrl.searchParams.get("login") ?? "");
  const target = isValidLogin(login) ? `/u/${login}` : "/#top";
  return NextResponse.redirect(new URL(target, originOf(req)), 303);
}

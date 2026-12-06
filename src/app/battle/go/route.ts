import { NextResponse, type NextRequest } from "next/server";
import { originOf } from "@/lib/http/origin";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export function GET(req: NextRequest) {
  const [a, b] = ["a", "b"].map((k) => normalizeLogin(req.nextUrl.searchParams.get(k) ?? ""));
  const target = isValidLogin(a) && isValidLogin(b) ? `/battle/${a}/${b}` : "/battle?sim=invalido";
  return NextResponse.redirect(new URL(target, originOf(req)), 303);
}

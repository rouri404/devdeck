import { NextResponse, type NextRequest } from "next/server";
import { appOrigin } from "@/lib/auth/cookies";
import { SESSION_COOKIE } from "@/lib/auth/session";

export function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/", appOrigin(req)), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}

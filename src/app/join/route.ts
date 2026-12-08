import { NextResponse, type NextRequest } from "next/server";
import { matchDeps } from "@/lib/match/deps";
import { findByCode } from "@/lib/match/service";
import { originOf } from "@/lib/http/origin";

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("code") ?? "";
  const id = await findByCode(matchDeps(), raw).catch(() => null);
  const to = id ? `/match/${id}` : `/battle?code=invalid#entrar`;
  return NextResponse.redirect(new URL(to, originOf(req)), { status: 303, headers: { "Cache-Control": "no-store" } });
}

import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/errors";
import { loadCard } from "@/lib/card/data";

export async function GET(_req: Request, { params }: { params: Promise<{ login: string }> }) {
  const r = await loadCard((await params).login);
  if (!r.ok) {
    const e = apiError(r.code, r.login, r.resetAt);
    return NextResponse.json(e.body, { status: e.status, headers: e.headers });
  }
  return NextResponse.json(r.card, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}

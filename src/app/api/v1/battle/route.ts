import { NextResponse, type NextRequest } from "next/server";
import { apiError } from "@/lib/api/errors";
import { loadCard } from "@/lib/card/data";
import { battle } from "@/lib/rules/battle";
import { tags } from "@/lib/cache/tags";
import { cdnHeaders, POLICY } from "@/lib/http/cdn";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const extra = [...q.keys()].filter((k) => k !== "a" && k !== "b");
  if (!q.get("a") || !q.get("b") || extra.length) {
    return NextResponse.json({ error: { code: "INVALID_PARAM", message: "Use só os parâmetros a e b, com um login em cada" } }, { status: 400 });
  }
  const [a, b] = await Promise.all([loadCard(q.get("a")!), loadCard(q.get("b")!)]);
  for (const r of [a, b]) {
    if (!r.ok) {
      const e = apiError(r.code, r.login, r.resetAt);
      return NextResponse.json(e.body, { status: e.status, headers: e.headers });
    }
  }
  if (!a.ok || !b.ok) throw new Error("inalcançável");
  return NextResponse.json(battle(a.card, b.card), { headers: cdnHeaders(POLICY.api, [tags.card(a.login), tags.card(b.login)]) });
}

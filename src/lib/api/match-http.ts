import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { tags } from "@/lib/cache/tags";
import { apiError } from "@/lib/api/errors";
import { currentUser } from "@/lib/auth/current";
import { loadCard } from "@/lib/card/data";
import type { MatchOutcome } from "@/lib/match/service";
import type { CardModel } from "@/lib/types";
import { matchError } from "./match-errors";

const NO_STORE = { "Cache-Control": "no-store" };

export function errorResponse(e: { status: number; body: unknown; headers?: Record<string, string> }) {
  return NextResponse.json(e.body, { status: e.status, headers: { ...e.headers, ...NO_STORE } });
}

export function outcome(r: MatchOutcome) {
  if (!r.ok) return errorResponse(matchError(r.error));
  const v = r.view;
  if (v.status === "fim" && v.mode === "desafio" && v.players.b) {
    for (const p of [v.players.a, v.players.b]) revalidateTag(tags.duels(p!.login), { expire: 0 });
  }
  return NextResponse.json({ ...r.view, now: Date.now() }, { headers: NO_STORE });
}

export async function cardOf(login: string): Promise<{ card: CardModel } | { res: NextResponse }> {
  const r = await loadCard(login);
  if (!r.ok) return { res: errorResponse(apiError(r.code, r.login, r.resetAt)) };
  return { card: r.card };
}

export async function signedIn() {
  const user = await currentUser();
  return user ? { user } : { res: errorResponse(matchError("LOGIN")) };
}

export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" ? b : {};
  } catch {
    return {};
  }
}

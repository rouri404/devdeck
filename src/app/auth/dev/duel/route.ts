import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/current";
import { devLoginEnabled } from "@/lib/auth/github-oauth";
import { tags } from "@/lib/cache/tags";
import { loadCard } from "@/lib/card/data";
import { duelDeps } from "@/lib/duel/deps";
import { createDuel } from "@/lib/duel/service";
import { normalizeLogin } from "@/lib/github/login";

// Duelos por escrito não se criam mais pelo site; os testes de ponta a ponta ainda precisam de pendentes para responder.
export async function POST(req: Request) {
  if (!devLoginEnabled()) return new NextResponse("Not found", { status: 404 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "login" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const [me, them] = await Promise.all([loadCard(user.login), loadCard(normalizeLogin(String(b.opponent ?? "")))]);
  if (!me.ok || !them.ok) return NextResponse.json({ error: "card" }, { status: 400 });
  const r = await createDuel(duelDeps(), { challenger: me.card, hand: b.hand, mode: b.mode === "treino" ? "treino" : "desafio", opponentLogin: them.card.login, opponent: them.card, now: new Date() });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  for (const l of [me.card.login, them.card.login]) revalidateTag(tags.duels(l), { expire: 0 });
  return NextResponse.json({ id: r.duel.id });
}

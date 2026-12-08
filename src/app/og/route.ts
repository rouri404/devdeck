import type { NextRequest } from "next/server";
import { loadCard } from "@/lib/card/data";
import { tags } from "@/lib/cache/tags";
import { cdnHeaders, POLICY } from "@/lib/http/cdn";
import { matchDeps } from "@/lib/match/deps";
import { readMatch } from "@/lib/match/service";
import { cardPng, shareImage, type Slot } from "@/lib/og/image";
import { cardShare, matchShare, type Share } from "@/lib/og/text";

const SITE: Share = { title: "Seu GitHub em carta", sub: "Stats, raridade e tipo calculados do seu perfil público. Lutas de cartas ao vivo" };
const png = (body: Uint8Array, headers: Record<string, string>) =>
  new Response(Buffer.from(body), { headers: { "Content-Type": "image/png", ...headers } });
const back = (label: string): Slot => ({ kind: "back", label });

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const u = q.get("u");
  const m = q.get("m");

  if (m) {
    const r = await readMatch(matchDeps(), m, null);
    if (!r.ok) return png(await shareImage({ title: "Mesa fechada", sub: "Luta ao vivo no devdeck" }, [back("devdeck")]), cdnHeaders(POLICY.cardError));
    const v = r.view;
    const a = (await cardPng(await loadCard(v.players.a.login))) ?? back(`@${v.players.a.login}`);
    const b = v.players.b
      ? ((await cardPng(await loadCard(v.players.b.login))) ?? back(`@${v.players.b.login}`))
      : v.status === "aberta" ? ({ kind: "back", label: "você?", open: true } as Slot) : null;
    return png(await shareImage(matchShare(v), b ? [a, b] : [a]), { "Cache-Control": "public, max-age=60, s-maxage=300" });
  }

  const [ba, bb] = [q.get("a"), q.get("b")];
  if (ba && bb) {
    const [ra, rb] = await Promise.all([loadCard(ba), loadCard(bb)]);
    const slots = [(await cardPng(ra)) ?? back(`@${ba}`), (await cardPng(rb)) ?? back(`@${bb}`)];
    return png(await shareImage({ title: `@${ra.login} contra @${rb.login}`, sub: "Batalha no devdeck" }, slots), cdnHeaders(ra.ok && rb.ok ? POLICY.cardImage : POLICY.cardError));
  }

  if (u) {
    const r = await loadCard(u);
    const c = await cardPng(r);
    if (!r.ok || !c) return png(await shareImage(SITE, [back(`@${u}`)]), cdnHeaders(POLICY.cardError));
    return png(await shareImage(cardShare(r.card), [c]), cdnHeaders(POLICY.cardImage, [tags.card(r.login)]));
  }

  return png(await shareImage(SITE, [back("@seu-usuario"), back("@você")]), cdnHeaders(POLICY.cardImage));
}

import type { NextRequest } from "next/server";
import { avatarDataUri } from "@/lib/card-image/avatar";
import { parseCardFile, parseImageParams } from "@/lib/card-image/params";
import { cardSvg, errorSvg, svgToPng, type ImageErrorCode } from "@/lib/card-image/render";
import { loadCard } from "@/lib/card/data";
import { tags } from "@/lib/cache/tags";
import { cdnHeaders, POLICY } from "@/lib/http/cdn";

const CSP = "default-src 'none'; img-src data:; style-src 'unsafe-inline'";

export async function GET(req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const parsed = parseCardFile((await params).file);
  if (!parsed) return new Response("Use /card/{login}.svg ou /card/{login}.png", { status: 400 });
  const opts = parseImageParams(req.nextUrl.searchParams, parsed.format);
  if (!opts.ok) return new Response(opts.message, { status: 400 });

  const send = (svg: string, headers: Record<string, string>) =>
    parsed.format === "svg"
      ? new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Content-Security-Policy": CSP, ...headers } })
      : new Response(Buffer.from(svgToPng(svg, opts.scale)), { headers: { "Content-Type": "image/png", ...headers } });

  const r = await loadCard(parsed.login);
  if (!r.ok) {
    // Erro vira uma carta de erro com 200 para não quebrar a imagem no README.
    const code: ImageErrorCode =
      r.code === "USER_NOT_FOUND" || r.code === "ORG_NOT_SUPPORTED" || r.code === "INVALID_LOGIN" ? r.code : r.code === "RATE_LIMITED" ? "QUEUED" : "UPSTREAM_ERROR";
    return send(await errorSvg(code, parsed.login, opts), { "X-DevDeck-Error": code, ...cdnHeaders(POLICY.cardError) });
  }
  const svg = await cardSvg(
    { card: r.card, createdYear: new Date(r.snapshot.createdAt).getUTCFullYear(), repoCount: r.snapshot.repoTotalCount, calendar: r.snapshot.lastYear.calendar },
    { ...opts, avatar: r.card.avatarUrl ? await avatarDataUri(r.card.avatarUrl) : null },
  );
  return send(svg, cdnHeaders(POLICY.cardImage, [tags.card(r.login)]));
}

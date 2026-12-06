const H = 3600;
const D = 24 * H;

export type CachePolicy = { browser: number; cdn: number; swr: number };

export const POLICY = {
  cardImage: { browser: H, cdn: 6 * H, swr: 7 * D },
  cardError: { browser: 60, cdn: 300, swr: 0 },
  api: { browser: 300, cdn: 6 * H, swr: D },
} satisfies Record<string, CachePolicy>;

export function cdnHeaders(p: CachePolicy, tags: string[] = []): Record<string, string> {
  const shared = `public, s-maxage=${p.cdn}${p.swr ? `, stale-while-revalidate=${p.swr}` : ""}`;
  const ok = tags.filter((t) => !t.includes(",") && Buffer.byteLength(t) <= 256).slice(0, 128);
  return {
    "Cache-Control": `public, max-age=${p.browser}`,
    "CDN-Cache-Control": shared,
    "Vercel-CDN-Cache-Control": shared,
    ...(ok.length ? { "Vercel-Cache-Tag": ok.join(",") } : {}),
  };
}

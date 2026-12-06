import { describe, expect, test } from "vitest";
import { cdnHeaders, POLICY } from "@/lib/http/cdn";

describe("cdnHeaders", () => {
  test("separa navegador, CDN da Vercel e outras CDNs, com tags para purgar", () => {
    expect(cdnHeaders(POLICY.cardImage, ["card:ana"])).toEqual({
      "Cache-Control": "public, max-age=3600",
      "CDN-Cache-Control": "public, s-maxage=21600, stale-while-revalidate=604800",
      "Vercel-CDN-Cache-Control": "public, s-maxage=21600, stale-while-revalidate=604800",
      "Vercel-Cache-Tag": "card:ana",
    });
  });

  test("sem tags não manda o cabeçalho de tag, e várias tags vão separadas por vírgula", () => {
    expect(cdnHeaders(POLICY.cardError)).not.toHaveProperty("Vercel-Cache-Tag");
    expect(cdnHeaders(POLICY.api, ["card:a", "card:b"])["Vercel-Cache-Tag"]).toBe("card:a,card:b");
  });

  test("erro passageiro fica pouco tempo na CDN e não é servido velho", () => {
    expect(cdnHeaders(POLICY.cardError)["Vercel-CDN-Cache-Control"]).toBe("public, s-maxage=300");
  });

  test("tags com vírgula ou longas demais são descartadas", () => {
    expect(cdnHeaders(POLICY.api, ["card:a,b", "x".repeat(300), "card:ok"])["Vercel-Cache-Tag"]).toBe("card:ok");
  });
});

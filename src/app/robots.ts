import type { MetadataRoute } from "next";

const BASE = process.env.APP_URL || "https://devdeck.cotoo.dev";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/me", "/match/", "/duel/", "/auth/"] },
    sitemap: `${BASE}/sitemap.xml`,
  };
}

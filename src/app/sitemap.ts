import type { MetadataRoute } from "next";

const BASE = process.env.APP_URL || "https://devdeck.cotoo.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/battle", "/readme", "/about"].map((path) => ({ url: `${BASE}${path}`, changeFrequency: "weekly", priority: path === "/" ? 1 : 0.6 }));
}

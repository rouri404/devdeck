import { cacheLife } from "next/cache";

export async function avatarDataUri(url: string): Promise<string | null> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 7 * 86400 });
  if (!url.startsWith("https://avatars.githubusercontent.com/")) return null;
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}s=176`, { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpeg|gif|webp)$/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 512 * 1024) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

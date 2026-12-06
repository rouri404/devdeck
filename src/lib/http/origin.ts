type Env = Record<string, string | undefined>;
const HOST = /^[a-z0-9.-]+(:\d{1,5})?$/i;

export function originOf(req: { url: string; headers: Headers }, env: Env = process.env): string {
  if (env.APP_URL) return env.APP_URL.replace(/\/$/, "");
  const fallback = new URL(req.url);
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0].trim();
  if (!HOST.test(host)) return fallback.origin;
  const proto = (req.headers.get("x-forwarded-proto") ?? fallback.protocol.replace(":", "")).split(",")[0].trim();
  return `${proto === "https" ? "https" : "http"}://${host}`;
}

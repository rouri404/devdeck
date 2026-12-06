import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export type ImageFormat = "svg" | "png";
export interface ImageParams {
  ok: true;
  theme: "dark" | "light";
  lang: "pt" | "en";
  scale: 1 | 2;
}

export function parseCardFile(file: string): { login: string; format: ImageFormat } | null {
  const m = /^(.+)\.(svg|png)$/i.exec(file);
  if (!m) return null;
  const login = normalizeLogin(decodeURIComponent(m[1]));
  return isValidLogin(login) ? { login, format: m[2].toLowerCase() as ImageFormat } : null;
}

const ALLOWED: Record<string, readonly string[]> = { theme: ["dark", "light"], lang: ["pt", "en"], layout: ["card"], scale: ["1", "2"] };

export function parseImageParams(q: URLSearchParams, format: ImageFormat): ImageParams | { ok: false; message: string } {
  for (const key of new Set(q.keys())) {
    const values = q.getAll(key);
    const allowed = ALLOWED[key];
    if (!allowed || (key === "scale" && format === "svg")) return { ok: false, message: `Parâmetro desconhecido: ${key}` };
    if (values.length > 1 || !allowed.includes(values[0])) return { ok: false, message: `Valor inválido para ${key}` };
  }
  return {
    ok: true,
    theme: q.get("theme") === "light" ? "light" : "dark",
    lang: q.get("lang") === "en" ? "en" : "pt",
    scale: format === "svg" || q.get("scale") === "1" ? 1 : 2,
  };
}

import { matchDeps } from "@/lib/match/deps";
import { findByCode } from "@/lib/match/service";

const H = { "Cache-Control": "no-store" };

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const id = await findByCode(matchDeps(), (await params).code).catch(() => null);
  return id
    ? Response.json({ id }, { headers: H })
    : Response.json({ error: { code: "NOT_FOUND", message: "Código não encontrado" } }, { status: 404, headers: H });
}

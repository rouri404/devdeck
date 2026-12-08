import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth/current";
import { ablyToken } from "@/lib/match/ably";
import { ablyKey, matchDeps } from "@/lib/match/deps";
import { readMatch } from "@/lib/match/service";

const NO_STORE = { "Cache-Control": "no-store" };
const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE });

export async function GET(req: NextRequest) {
  const key = ablyKey();
  if (!key) return fail(404, "REALTIME_OFF", "Tempo real desligado");
  const user = await currentUser();
  if (!user) return fail(401, "LOGIN", "Entre para lutar");
  const id = req.nextUrl.searchParams.get("match") ?? "";
  const r = await readMatch(matchDeps(), id, user.login);
  if (!r.ok) return fail(404, "NOT_FOUND", "Luta não encontrada");
  if (!r.view.you) return fail(403, "NAO_E_JOGADOR", "Você não está nessa luta");
  try {
    return NextResponse.json(await ablyToken(key, user.login, id), { headers: NO_STORE });
  } catch (e) {
    console.error(e);
    return fail(502, "REALTIME_ERROR", "Tempo real indisponível");
  }
}

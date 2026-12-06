import { NextResponse, type NextRequest } from "next/server";
import { duelExists } from "@/lib/duel/service";
import { duelDeps } from "@/lib/duel/deps";

export async function proxy(req: NextRequest) {
  const id = decodeURIComponent(req.nextUrl.pathname.split("/")[2] ?? "");
  const exists = await duelExists(duelDeps(), id).catch(() => true);
  return exists ? NextResponse.next() : NextResponse.rewrite(new URL("/_duelo-inexistente", req.url));
}

export const config = { matcher: "/duel/:id" };

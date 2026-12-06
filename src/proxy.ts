import { NextResponse, type NextRequest } from "next/server";
import { duelExists } from "@/lib/duel/service";
import { kv } from "@/lib/store/kv";

export async function proxy(req: NextRequest) {
  const id = decodeURIComponent(req.nextUrl.pathname.split("/")[2] ?? "");
  const exists = await duelExists(kv(), id).catch(() => true);
  return exists ? NextResponse.next() : NextResponse.rewrite(new URL("/_duelo-inexistente", req.url));
}

export const config = { matcher: "/duel/:id" };

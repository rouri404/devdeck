import { kv } from "@/lib/store/kv";
import { countVisit } from "@/lib/visits/count";

export async function POST(req: Request) {
  await countVisit(kv(), req.headers, new Date()).catch((e) => console.error("contar visita falhou", e));
  return new Response(null, { status: 204 });
}

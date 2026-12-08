import { body, outcome, signedIn } from "@/lib/api/match-http";
import { matchDeps } from "@/lib/match/deps";
import { playCard } from "@/lib/match/service";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await signedIn();
  if ("res" in s) return s.res;
  const b = await body(req);
  return outcome(await playCard(matchDeps(), (await params).id, s.user.login, typeof b.card === "string" ? b.card : "", Number.isInteger(b.round) ? (b.round as number) : undefined));
}

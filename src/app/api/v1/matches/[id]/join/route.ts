import { cardOf, outcome, signedIn } from "@/lib/api/match-http";
import { matchDeps } from "@/lib/match/deps";
import { joinMatch } from "@/lib/match/service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await signedIn();
  if ("res" in s) return s.res;
  const me = await cardOf(s.user.login);
  if ("res" in me) return me.res;
  return outcome(await joinMatch(matchDeps(), (await params).id, me.card));
}

import { outcome, signedIn } from "@/lib/api/match-http";
import { matchDeps } from "@/lib/match/deps";
import { rematchMatch } from "@/lib/match/service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await signedIn();
  if ("res" in s) return s.res;
  return outcome(await rematchMatch(matchDeps(), (await params).id, s.user.login));
}

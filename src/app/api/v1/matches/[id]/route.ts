import { outcome } from "@/lib/api/match-http";
import { currentUser } from "@/lib/auth/current";
import { matchDeps } from "@/lib/match/deps";
import { readMatch } from "@/lib/match/service";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  return outcome(await readMatch(matchDeps(), (await params).id, user?.login ?? null));
}

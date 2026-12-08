import { body, cardOf, errorResponse, outcome, signedIn } from "@/lib/api/match-http";
import { matchDeps } from "@/lib/match/deps";
import { createTable, createTraining } from "@/lib/match/service";

export async function POST(req: Request) {
  const s = await signedIn();
  if ("res" in s) return s.res;
  const b = await body(req);
  const me = await cardOf(s.user.login);
  if ("res" in me) return me.res;
  if (b.mode === "desafio") return outcome(await createTable(matchDeps(), me.card));
  if (b.mode !== "treino" || typeof b.opponent !== "string") {
    return errorResponse({ status: 400, body: { error: { code: "INVALID_PARAM", message: "Use mode desafio, ou treino com opponent" } } });
  }
  const bot = await cardOf(b.opponent);
  if ("res" in bot) return bot.res;
  return outcome(await createTraining(matchDeps(), me.card, bot.card));
}

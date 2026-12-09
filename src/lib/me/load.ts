import { cache } from "react";
import { io } from "next/cache";
import { currentUser } from "@/lib/auth/current";
import { loadCard } from "@/lib/card/data";
import { cachedDeck } from "@/lib/deck/cached";
import { cachedDuels, cachedRecord } from "@/lib/duel/cached";
import { matchRepo } from "@/lib/match/deps";
import { prefsRepo } from "@/lib/prefs/repo";

export const meData = cache(async () => {
  const user = await currentUser();
  if (!user) return null;
  await io();
  const now = new Date();
  const [card, duels, record, deck, matches, historyHidden] = await Promise.all([
    loadCard(user.login),
    cachedDuels(user.login, now).catch(() => []),
    cachedRecord(user.login).catch(() => ({ v: 0, d: 0, e: 0 })),
    cachedDeck(user.login).catch(() => []),
    matchRepo()
      .recent(user.login, 10)
      .catch(() => []),
    prefsRepo()
      .historyHidden(user.login)
      .catch(() => false),
  ]);
  const mine = (l: string) => l.toLowerCase() === user.login.toLowerCase();
  const waiting = duels.filter((d) => d.status === "pendente" && !mine(d.challenger.card.login));
  const rivals = [
    ...new Set(
      [...matches.map((m) => (mine(m.a) ? m.b : m.a)), ...duels.map((d) => (mine(d.challenger.card.login) ? d.opponent.login : d.challenger.card.login))].map((l) =>
        l.toLowerCase(),
      ),
    ),
  ].slice(0, 5);
  return { user, card, duels, record, deck, matches, waiting, rivals, now, historyHidden };
});

export type MeData = NonNullable<Awaited<ReturnType<typeof meData>>>;

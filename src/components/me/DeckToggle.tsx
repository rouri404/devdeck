import { currentUser } from "@/lib/auth/current";
import { cachedDeck } from "@/lib/deck/cached";
import { DeckButton } from "./DeckButton";

export async function DeckToggle({ login }: { login: string }) {
  const user = await currentUser();
  if (!user || user.login.toLowerCase() === login.toLowerCase()) return null;
  const deck = await cachedDeck(user.login).catch(() => []);
  return <DeckButton login={login} inDeck={deck.some((d) => d.login.toLowerCase() === login.toLowerCase())} />;
}

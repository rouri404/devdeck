import { cacheLife, cacheTag } from "next/cache";
import { tags } from "@/lib/cache/tags";
import { deckRepo } from "@/lib/deck/deps";
import type { DeckEntry } from "@/lib/deck/repo";

async function deckRaw(owner: string): Promise<DeckEntry[]> {
  "use cache: remote";
  cacheTag(tags.deck(owner));
  cacheLife({ stale: 60, revalidate: 24 * 3600, expire: 7 * 24 * 3600 });
  return deckRepo().list(owner);
}

export const cachedDeck = (owner: string) => deckRaw(owner.toLowerCase());

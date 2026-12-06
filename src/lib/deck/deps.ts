import { db } from "@/lib/store/db";
import { memoryDeckRepo, pgDeckRepo, type DeckRepo } from "@/lib/deck/repo";

let memory: DeckRepo | null = null;

export function deckRepo(): DeckRepo {
  const pool = db();
  return pool ? pgDeckRepo(pool) : (memory ??= memoryDeckRepo());
}

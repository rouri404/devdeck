import type { DeckEntry, DeckRepo } from "./repo";

export const DECK_LIMIT = 30;

export type SaveResult = { ok: true } | { ok: false; code: "SELF" | "FULL" };

export async function saveToDeck(repo: DeckRepo, owner: string, e: DeckEntry, now: Date): Promise<SaveResult> {
  if (owner.toLowerCase() === e.login.toLowerCase()) return { ok: false, code: "SELF" };
  if (!(await repo.has(owner, e.login)) && (await repo.count(owner)) >= DECK_LIMIT) return { ok: false, code: "FULL" };
  await repo.add(owner, e, now);
  return { ok: true };
}

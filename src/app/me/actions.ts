"use server";

import { updateTag } from "next/cache";
import { currentUser } from "@/lib/auth/current";
import { tags } from "@/lib/cache/tags";
import { loadCard } from "@/lib/card/data";
import { deckRepo } from "@/lib/deck/deps";
import { DECK_LIMIT, saveToDeck } from "@/lib/deck/service";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export type DeckState = { inDeck: boolean; error: string | null };

export async function toggleDeck(prev: DeckState, fd: FormData): Promise<DeckState> {
  const user = await currentUser();
  if (!user) return { ...prev, error: "Entre com o GitHub para guardar cartas" };
  const login = normalizeLogin(String(fd.get("login") ?? ""));
  if (!isValidLogin(login)) return { ...prev, error: "Login inválido" };
  const repo = deckRepo();

  if (await repo.has(user.login, login)) {
    await repo.remove(user.login, login);
    updateTag(tags.deck(user.login));
    return { inDeck: false, error: null };
  }
  const r = await loadCard(login);
  if (!r.ok) return { ...prev, error: "Não deu para carregar essa carta agora" };
  const saved = await saveToDeck(repo, user.login, { login: r.card.login, ovr: r.card.ovr, type: r.card.type }, new Date());
  if (!saved.ok) return { ...prev, error: saved.code === "FULL" ? `O deck guarda até ${DECK_LIMIT} cartas. Tire uma para guardar outra` : "Sua carta já está no painel" };
  updateTag(tags.deck(user.login));
  return { inDeck: true, error: null };
}

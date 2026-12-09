"use server";

import { revalidatePath, updateTag } from "next/cache";
import { currentUser } from "@/lib/auth/current";
import { tags } from "@/lib/cache/tags";
import { loadCard } from "@/lib/card/data";
import { deckRepo } from "@/lib/deck/deps";
import { DECK_LIMIT, saveToDeck } from "@/lib/deck/service";
import { prefsRepo } from "@/lib/prefs/repo";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export type DeckState = { inDeck: boolean; error: string | null };

export async function toggleDeck(prev: DeckState, fd: FormData): Promise<DeckState> {
  const user = await currentUser();
  if (!user) return { ...prev, error: "Entre com o GitHub" };
  const login = normalizeLogin(String(fd.get("login") ?? ""));
  if (!isValidLogin(login)) return { ...prev, error: "Login inválido" };
  const repo = deckRepo();

  if (await repo.has(user.login, login)) {
    await repo.remove(user.login, login);
    updateTag(tags.deck(user.login));
    return { inDeck: false, error: null };
  }
  const r = await loadCard(login);
  if (!r.ok) return { ...prev, error: "Carta indisponível" };
  const saved = await saveToDeck(repo, user.login, { login: r.card.login, ovr: r.card.ovr, type: r.card.type }, new Date());
  if (!saved.ok) return { ...prev, error: saved.code === "FULL" ? `Deck cheio: máximo de ${DECK_LIMIT} cartas` : "Esta é a sua carta" };
  updateTag(tags.deck(user.login));
  return { inDeck: true, error: null };
}

export async function removeFromDeck(fd: FormData): Promise<void> {
  const user = await currentUser();
  const login = normalizeLogin(String(fd.get("login") ?? ""));
  if (!user || !isValidLogin(login)) return;
  await deckRepo().remove(user.login, login);
  updateTag(tags.deck(user.login));
}

export async function setHistoryVisible(fd: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) return;
  await prefsRepo().setHistoryHidden(user.login, fd.get("visible") !== "on");
  revalidatePath("/me");
  revalidatePath(`/u/${user.login}`);
}

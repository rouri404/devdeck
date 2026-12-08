"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { tags } from "@/lib/cache/tags";
import { currentUser } from "@/lib/auth/current";
import { loadCard } from "@/lib/card/data";
import { acceptDuel, type DuelError } from "@/lib/duel/service";
import { duelDeps } from "@/lib/duel/deps";

export type DuelFormState = { error: string | null };

const ERRORS: Record<DuelError, string> = {
  HAND: "Escolha três stats diferentes",
  SELF: "Não é possível desafiar a própria carta",
  QUOTA: "Limite de 20 duelos por dia",
  NOT_FOUND: "Duelo inexistente",
  NOT_PENDING: "Duelo já jogado",
  EXPIRED: "Desafio expirado",
  NOT_OPPONENT: "Só o desafiado pode responder",
};

const CARD_ERRORS: Record<string, (l: string) => string> = {
  INVALID_LOGIN: (l) => `"${l}": login inválido`,
  USER_NOT_FOUND: (l) => `@${l} não existe no GitHub`,
  ORG_NOT_SUPPORTED: (l) => `@${l} é uma organização`,
  RATE_LIMITED: () => "Limite do GitHub atingido. Tente mais tarde",
};
const cardError = (code: string, login: string) => (CARD_ERRORS[code] ?? (() => "GitHub indisponível"))(login);
const handOf = (f: FormData) => [f.get("hand0"), f.get("hand1"), f.get("hand2")];

export async function acceptDuelAction(_: DuelFormState, form: FormData): Promise<DuelFormState> {
  const user = await currentUser();
  if (!user) return { error: "Entre com o GitHub" };
  const id = String(form.get("id") ?? "");
  const me = await loadCard(user.login);
  if (!me.ok) return { error: cardError(me.code, me.login) };
  const r = await acceptDuel(duelDeps(), { id, viewer: user.login, card: me.card, hand: handOf(form), now: new Date() });
  if (!r.ok) return { error: ERRORS[r.error] };
  updateTag(tags.duel(id));
  updateTag(tags.duels(r.duel.challenger.card.login));
  updateTag(tags.duels(me.card.login));
  redirect(`/duel/${id}`);
}

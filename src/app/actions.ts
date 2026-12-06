"use server";

import { redirect } from "next/navigation";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";

export type GoToCardState = { error: string | null; value: string };

export async function goToCard(_prev: GoToCardState, formData: FormData): Promise<GoToCardState> {
  const raw = String(formData.get("login") ?? "");
  const login = normalizeLogin(raw);
  if (!login) return { error: "Digite um usuário do GitHub", value: raw };
  if (!isValidLogin(login)) return { error: "Esse não parece um usuário do GitHub: use letras, números e hífens simples", value: raw };
  redirect(`/u/${login}`);
}

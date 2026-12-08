import { ELEMENTS, hasWon, resolveRound, type LiveCard } from "@/lib/rules/match";
import { EL_VERB } from "./LiveCardView";

export function roundText(you: LiveCard, them: LiveCard): { who: "voce" | "oponente" | "empate"; line: string } {
  const r = resolveRound(you, them);
  const who = r === "a" ? "voce" : r === "b" ? "oponente" : "empate";
  const end = who === "voce" ? "Você guarda a carta" : who === "oponente" ? "O oponente guarda a carta" : "Ninguém guarda";
  if (you.element !== them.element) {
    const [w, l] = who === "voce" ? [you, them] : [them, you];
    return { who, line: `${w.element} ${EL_VERB[w.element]} ${l.element}. ${end}` };
  }
  if (who === "empate") return { who, line: `Mesmo elemento, mesmo número. ${end}` };
  return { who, line: `Mesmo elemento, ${you.value} contra ${them.value}. ${end}` };
}

export function winText(kept: LiveCard[]): { won: boolean; line: string } {
  if (!kept.length) return { won: false, line: "Nenhuma carta guardada" };
  if (!hasWon(kept)) return { won: false, line: "Ainda não" };
  if (new Set(kept.map((c) => c.element)).size === 3) return { won: true, line: "Vitória: três elementos diferentes" };
  const e = ELEMENTS.find((x) => new Set(kept.filter((c) => c.element === x).map((c) => c.lang)).size >= 3)!;
  return { won: true, line: `Vitória: ${e} em três linguagens` };
}

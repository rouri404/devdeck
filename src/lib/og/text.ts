import type { MatchView } from "@/lib/match/engine";
import type { CardModel } from "@/lib/types";

export type Share = { title: string; sub: string };

const LIVE = "Luta ao vivo no devdeck";
const TIER = { comum: "Comum", rara: "Rara", lendaria: "Lendária" } as const;

export function matchShare(v: MatchView): Share {
  const a = `@${v.players.a.login}`;
  const b = v.players.b ? `@${v.players.b.login}` : null;
  if (v.status === "expirada") return { title: "Mesa fechada", sub: LIVE };
  if (v.mode === "treino" && b) return { title: `${a} treinando contra ${b}`, sub: "Treino contra o computador no devdeck" };
  if (!b) return { title: `${a} te chamou para uma luta`, sub: "Luta de cartas ao vivo. Cinco cartas na mão, 15 segundos por rodada" };
  if (v.status === "fim") {
    if (v.winner === "empate" || !v.winner) return { title: `${a} e ${b} empataram`, sub: LIVE };
    const [w, l] = v.winner === "a" ? [a, b] : [b, a];
    return { title: `${w} venceu ${l}`, sub: LIVE };
  }
  return { title: `${a} contra ${b}`, sub: LIVE };
}

export function cardShare(c: CardModel): Share {
  return { title: `@${c.login} no devdeck`, sub: `${TIER[c.rarity.tier]}, tipo ${c.type}, OVR ${c.ovr}` };
}

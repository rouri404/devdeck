import { STAT_ORDER, type CardModel, type ElementType, type RarityTier, type Stage, type StatKey, type Stats } from "@/lib/types";
import { beats } from "./element";
import { bandOf, CONSOLATION, NARRATION, TECH_DRAW_VERDICT } from "./narration";
import { fnv1a } from "./serial";

export type Hand = [StatKey, StatKey, StatKey];

export interface Fighter {
  login: string;
  name: string | null;
  avatarUrl: string;
  type: ElementType;
  stats: Stats;
  ovr: number;
  tier: RarityTier;
  stage: Stage;
  xp: number;
}

export interface DuelRound {
  a: StatKey;
  b: StatKey;
  aBase: number;
  bBase: number;
  aEff: number;
  bEff: number;
  counter: "a" | "b" | null;
  momentum: "a" | "b" | null;
  winner: "a" | "b" | "empate";
  narration: string;
}

export interface DuelResult {
  rounds: DuelRound[];
  score: { a: number; b: number };
  winner: "a" | "b" | "empate";
  decidedBy: "rodadas" | "soma" | "xp" | "empate";
  typeAdvantage: "a" | "b" | null;
  verdict: string;
}

export const TYPE_BONUS = 1.15;
export const COUNTER_BONUS = 1.2;
export const MOMENTUM_BONUS = 1.05;

export const COUNTERS: Record<StatKey, StatKey> = {
  poder: "carisma",
  carisma: "sinergia",
  sinergia: "versatilidade",
  versatilidade: "constancia",
  constancia: "velocidade",
  velocidade: "poder",
};

export const COUNTER_LINE: Record<StatKey, string> = {
  poder: "estrelas falam mais alto que seguidores",
  carisma: "a comunidade puxa o time inteiro",
  sinergia: "o time cobre todas as linguagens",
  versatilidade: "trocar de stack quebra qualquer rotina",
  constancia: "devagar e sempre passa o apressado",
  velocidade: "o commit sai antes da estrela chegar",
};

export function isHand(x: unknown): x is Hand {
  return Array.isArray(x) && x.length === 3 && new Set(x).size === 3 && x.every((s) => (STAT_ORDER as readonly unknown[]).includes(s));
}

export function fighterOf(card: CardModel): Fighter {
  return {
    login: card.login,
    name: card.name,
    avatarUrl: card.avatarUrl,
    type: card.type,
    stats: card.stats,
    ovr: card.ovr,
    tier: card.rarity.tier,
    stage: card.evolution.stage,
    xp: card.evolution.xp,
  };
}

export function botHand(f: Fighter, seed: string): Hand {
  const top = [...STAT_ORDER].sort((x, y) => f.stats[y] - f.stats[x] || STAT_ORDER.indexOf(x) - STAT_ORDER.indexOf(y)).slice(0, 3);
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const order = perms[fnv1a(`${seed}:${f.login}`) % perms.length];
  return order.map((i) => top[i]) as Hand;
}

const tag = (login: string) => `@${login}`;
const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString("pt-BR");

export function duel(a: Fighter, aHand: Hand, b: Fighter, bHand: Hand): DuelResult {
  const typeA = beats(a.type, b.type) ? TYPE_BONUS : 1;
  const typeB = beats(b.type, a.type) ? TYPE_BONUS : 1;
  let last: "a" | "b" | null = null;
  let sumA = 0;
  let sumB = 0;

  const rounds = aHand.map((sa, i): DuelRound => {
    const sb = bHand[i];
    const counter = COUNTERS[sa] === sb ? "a" : COUNTERS[sb] === sa ? "b" : null;
    const momentum = last;
    const aEff = a.stats[sa] * typeA * (counter === "a" ? COUNTER_BONUS : 1) * (momentum === "a" ? MOMENTUM_BONUS : 1);
    const bEff = b.stats[sb] * typeB * (counter === "b" ? COUNTER_BONUS : 1) * (momentum === "b" ? MOMENTUM_BONUS : 1);
    sumA += aEff;
    sumB += bEff;
    const margin = Math.abs(aEff - bEff);
    const winner = margin < 1 ? "empate" : aEff > bEff ? "a" : "b";
    if (winner !== "empate") last = winner;
    else last = null;

    let narration: string;
    if (winner === "empate") {
      narration = `${fmt(aEff)} a ${fmt(bEff)}. Rodada empatada, ninguém leva`;
    } else {
      const [w, o, stat] = winner === "a" ? [a.login, b.login, sa] : [b.login, a.login, sb];
      const lines = NARRATION[stat][bandOf(margin)];
      narration = lines[fnv1a(`${a.login}|${b.login}|${i}`) % lines.length].replaceAll("{vencedor}", tag(w)).replaceAll("{oponente}", tag(o));
      if (counter === winner) narration = `Contra-ataque: ${COUNTER_LINE[stat]}. ${narration}`;
    }
    return { a: sa, b: sb, aBase: a.stats[sa], bBase: b.stats[sb], aEff, bEff, counter, momentum, winner, narration };
  });

  const score = { a: rounds.filter((r) => r.winner === "a").length, b: rounds.filter((r) => r.winner === "b").length };
  let winner: DuelResult["winner"] = "empate";
  let decidedBy: DuelResult["decidedBy"] = "empate";
  if (score.a !== score.b) {
    winner = score.a > score.b ? "a" : "b";
    decidedBy = "rodadas";
  } else if (Math.abs(sumA - sumB) >= 1e-9) {
    winner = sumA > sumB ? "a" : "b";
    decidedBy = "soma";
  } else if (a.xp !== b.xp) {
    winner = a.xp > b.xp ? "a" : "b";
    decidedBy = "xp";
  }

  let verdict = TECH_DRAW_VERDICT;
  if (winner !== "empate") {
    const [w, o] = winner === "a" ? [a.login, b.login] : [b.login, a.login];
    const how =
      decidedBy === "rodadas" ? `por ${Math.max(score.a, score.b)} a ${Math.min(score.a, score.b)}` : decidedBy === "soma" ? "no desempate pela soma" : "no desempate por XP";
    const line = CONSOLATION[fnv1a(`${a.login}|${b.login}|veredito`) % CONSOLATION.length];
    verdict = `${tag(w)} vence ${how}. ${line.replaceAll("{vencedor}", tag(w)).replaceAll("{oponente}", tag(o))}`;
  }

  return { rounds, score, winner, decidedBy, typeAdvantage: typeA > 1 ? "a" : typeB > 1 ? "b" : null, verdict };
}

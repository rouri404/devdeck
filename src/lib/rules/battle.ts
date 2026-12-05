import { STAT_ORDER, type BattleResult, type BattleRound, type CardModel } from "@/lib/types";
import { beats } from "./element";
import { bandOf, CONSOLATION, DRAW_NARRATION, MIRROR_VERDICT, NARRATION, STAT_LABEL, TECH_DRAW_VERDICT } from "./narration";
import { fnv1a } from "./serial";
import { RULES_VERSION } from "./version";

const ADVANTAGE = 1.15;
const EPS = 1e-9;

/** Escolha determinística que não depende da ordem dos dois devs. */
function pick(a: string, b: string, salt: string, n: number): number {
  return fnv1a([a, b].sort().join("|") + ":" + salt) % n;
}

const fill = (t: string, winner: string, other: string) =>
  t.replaceAll("{vencedor}", `@${winner}`).replaceAll("{oponente}", `@${other}`);

/** §4.7: batalha determinística e simétrica. */
export function battle(a: CardModel, b: CardModel): BattleResult {
  const advA = beats(a.type, b.type);
  const advB = beats(b.type, a.type);
  let sumA = 0;
  let sumB = 0;

  const rounds: BattleRound[] = STAT_ORDER.map((stat, i) => {
    const aEff = a.stats[stat] * (advA ? ADVANTAGE : 1);
    const bEff = b.stats[stat] * (advB ? ADVANTAGE : 1);
    sumA += aEff;
    sumB += bEff;
    const margin = Math.abs(aEff - bEff);
    if (margin < 1) {
      return { stat, a: a.stats[stat], b: b.stats[stat], aEff, bEff, winner: "empate", narration: DRAW_NARRATION.replace("{stat}", STAT_LABEL[stat]) };
    }
    const winner = aEff > bEff ? "a" : "b";
    const [w, o] = winner === "a" ? [a.login, b.login] : [b.login, a.login];
    const lines = NARRATION[stat][bandOf(margin)];
    return { stat, a: a.stats[stat], b: b.stats[stat], aEff, bEff, winner, narration: fill(lines[pick(a.login, b.login, String(i), 3)], w, o) };
  });

  const score = {
    a: rounds.filter((r) => r.winner === "a").length,
    b: rounds.filter((r) => r.winner === "b").length,
  };

  let winner: BattleResult["winner"] = "empate";
  let decidedBy: BattleResult["decidedBy"] = "empate-tecnico";
  if (score.a !== score.b) {
    winner = score.a > score.b ? "a" : "b";
    decidedBy = "rodadas";
  } else if (Math.abs(sumA - sumB) > EPS) {
    winner = sumA > sumB ? "a" : "b";
    decidedBy = "soma";
  } else if (a.evolution.xp !== b.evolution.xp) {
    winner = a.evolution.xp > b.evolution.xp ? "a" : "b";
    decidedBy = "xp";
  }

  let verdict = TECH_DRAW_VERDICT;
  if (a.login === b.login) verdict = MIRROR_VERDICT;
  else if (winner !== "empate") {
    const [w, o] = winner === "a" ? [a.login, b.login] : [b.login, a.login];
    const how = { rodadas: "nas rodadas", soma: "no desempate pela soma dos stats", xp: "no desempate por XP", "empate-tecnico": "" }[decidedBy];
    verdict = `@${w} vence ${how}. ${fill(CONSOLATION[pick(a.login, b.login, "veredito", CONSOLATION.length)], w, o)}`;
  }

  return {
    rulesVersion: RULES_VERSION,
    a: a.login,
    b: b.login,
    typeAdvantage: advA ? "a" : advB ? "b" : null,
    rounds,
    score,
    winner,
    decidedBy,
    verdict,
  };
}

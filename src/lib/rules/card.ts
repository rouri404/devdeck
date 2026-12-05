import type { CardModel, GithubSnapshot, HistorySnapshot } from "@/lib/types";
import { buildCodex, topSpecies } from "./codex";
import { typeOf } from "./element";
import { stageOf, totalXp } from "./evolution";
import { deriveMetrics } from "./metrics";
import { computeRarity } from "./rarity";
import { serialOf } from "./serial";
import { computeOvr, computeStats } from "./stats";
import { RULES_VERSION } from "./version";

/** Deriva o card do snapshot. Puro: o mesmo snapshot e o mesmo now dão o mesmo card. */
export function buildCard(s: GithubSnapshot, h: HistorySnapshot | null, now: Date): CardModel {
  const m = deriveMetrics(s, now);
  const codex = buildCodex(s.repos);
  const L = codex.length;
  const emptyProfile = s.repos.length === 0 && m.C365 + m.PR365 + m.REV365 + m.ISS365 === 0 && m.AD365 === 0;
  // §9.3: perfil vazio é a carta em branco, em bit e com stats zerados, mesmo com seguidores ou conta antiga
  const stats = emptyProfile ? computeStats({ ...m, S: 0, F: 0 }, 0) : computeStats(m, L);
  const xp = emptyProfile ? 0 : totalXp(h, s.currentYear, m.Y, now.getUTCFullYear());
  return {
    rulesVersion: RULES_VERSION,
    login: s.login,
    name: s.name,
    avatarUrl: s.avatarUrl,
    serial: serialOf(s.githubId),
    type: typeOf(codex),
    stats,
    ovr: computeOvr(stats),
    rarity: computeRarity(m.S, m.A90),
    evolution: { xp, ...stageOf(xp) },
    codex: topSpecies(codex, 3),
    badges: [],
    flags: {
      emptyProfile,
      partialData: s.partialData,
      stale: false,
    },
    raw: { ...m, L },
  };
}

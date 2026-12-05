import { STAT_ORDER, type CardModel } from "@/lib/types";
import { STAT_LABEL } from "@/lib/rules/narration";

const n = (v: number) => v.toLocaleString("pt-BR");
const bar = (v: number) => "█".repeat(Math.round(v / 10)).padEnd(10, "·");

/** Texto puro do card para o terminal. */
export function formatCard(card: CardModel): string {
  const lines: string[] = [];
  lines.push(`@${card.login}${card.name ? ` (${card.name})` : ""}  ${card.serial}`);
  lines.push(`OVR ${card.ovr}  ·  ${card.rarity.tier} (score ${card.rarity.score.toFixed(1)})  ·  tipo ${card.type}`);
  lines.push("");
  for (const stat of STAT_ORDER) {
    const v = card.stats[stat];
    lines.push(`  ${STAT_LABEL[stat].padEnd(14)} ${bar(v)} ${String(v).padStart(2)}`);
  }
  lines.push("");
  const { stage, xp, nextStageXp } = card.evolution;
  lines.push(`Estágio ${stage}, ${n(xp)} xp${nextStageXp === null ? " (estágio máximo)" : `, próximo em ${n(nextStageXp)}`}`);
  lines.push(
    card.codex.length === 0
      ? "Codex: nenhuma espécie ainda"
      : "Codex: " + card.codex.map((e) => `${e.name} nv ${e.level}${e.id === null ? " (não catalogada)" : ` #${String(e.id).padStart(3, "0")}`}`).join(", "),
  );
  if (card.flags.emptyProfile) lines.push("Perfil sem atividade pública: carta em branco");
  if (card.flags.partialData) lines.push("Aviso: só os primeiros 300 repositórios entraram na conta");
  lines.push("");
  lines.push(card.rulesVersion);
  return lines.join("\n");
}

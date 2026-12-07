import type { LoadErrorCode } from "@/lib/card/service";
import { CYCLE } from "@/lib/rules/element";
import { STAGES } from "@/lib/rules/evolution";
import { RARITY } from "@/lib/rules/rarity";
import type { CardModel, CodexEntry, GithubSnapshot, StatKey } from "@/lib/types";

export type Failure = { ok: false; code: LoadErrorCode; resetAt?: string };

export type ProfileView = { ok: true; name: string | null; since: number; raw: Record<string, number>; past: number[] } | Failure;

export type CardView =
  | { ok: true; card: CardModel; calendar: GithubSnapshot["lastYear"]["calendar"]; dex: string; historyMissing: boolean; fetchedAt: string }
  | Failure;

const n = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const count = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`);

export const LEVELS = ["ovo", "filhote", "jovem", "adulto", "ancião", "mítico"] as const;
export const RARITY_LABEL = { comum: "comum", rara: "rara", lendaria: "lendária" } as const;
export const RARITY_PIPS = { comum: 1, rara: 2, lendaria: 3 } as const;

export function readLines(p: Extract<ProfileView, { ok: true }>) {
  const r = p.raw;
  return {
    perfil: [p.name, `desde ${p.since}`, count(r.F, "seguidor", "seguidores")].filter(Boolean).join(", "),
    repositorios: [count(r.R, "público", "públicos"), count(r.S, "estrela", "estrelas"), count(r.L, "linguagem", "linguagens")].join(", "),
    contribuicoes: `${count(r.C365, "commit", "commits")} e ${count(r.AD365, "dia ativo", "dias ativos")} em 365 dias`,
    anteriores: p.past.length === 0 ? "nenhum" : p.past.length === 1 ? String(p.past[0]) : `${p.past[0]} a ${p.past[p.past.length - 1]}`,
  };
}

export function statSource(stat: StatKey, r: Record<string, number>): string {
  switch (stat) {
    case "poder":
      return count(r.S, "estrela", "estrelas");
    case "constancia":
      return `${count(r.AD365, "dia ativo", "dias ativos")} em 365`;
    case "velocidade":
      return `${count(r.C365, "commit", "commits")} em 365 dias`;
    case "sinergia":
      return `${list([count(r.PR365, "PR", "PRs"), count(r.REV365, "review", "reviews"), count(r.ISS365, "issue", "issues")])} em 365 dias`;
    case "versatilidade":
      return count(r.L, "linguagem", "linguagens");
    case "carisma":
      return count(r.F, "seguidor", "seguidores");
  }
}

export const STAT_WHY: Record<StatKey, string> = {
  poder: "Soma das estrelas dos repositórios próprios que não são fork. 10 mil valem 99, em escala logarítmica",
  constancia: "Dias com pelo menos uma contribuição pública nos últimos 365. 250 dias valem 99",
  velocidade: "Commits públicos dos últimos 365 dias, em qualquer repositório. 2 mil valem 99, em escala logarítmica",
  sinergia: "PRs, reviews e metade das issues dos últimos 365 dias. 500 valem 99, em escala logarítmica",
  versatilidade: "Linguagens que são a principal ou têm 20% do código em algum repositório próprio. 12 valem 99",
  carisma: "Seguidores no GitHub. 10 mil valem 99, em escala logarítmica",
};

export const OVR_WHY = "Média ponderada: poder 25%, constância 20%, velocidade 20%, sinergia 15%, versatilidade 10% e carisma 10%";

export function raritySource(card: CardModel): string {
  return `${count(card.raw.S, "estrela", "estrelas")}, ${count(card.raw.A90, "contribuição", "contribuições")} em 90 dias`;
}

export function rarityWhy(card: CardModel): string {
  const { score, tier } = card.rarity;
  const base = `${n(score)} pontos: estrelas valem 60% e contribuições dos últimos 90 dias, 40%. Rara a partir de ${RARITY.rara}, lendária a partir de ${RARITY.lendaria}`;
  const stars = n(RARITY.minStarsForRare);
  if (tier === "rara" && score < RARITY.rara) return `${base}. Com ${stars} estrelas, a carta é no mínimo rara`;
  if (tier === "rara" && score >= RARITY.lendaria) return `${base}. Lendária exige ${stars} estrelas e ${RARITY.minA90ForLegendary} contribuições em 90 dias`;
  return base;
}

function matchup(t: CardModel["type"]) {
  if (t === "neutro") return null;
  const i = CYCLE.indexOf(t);
  return { beats: CYCLE[(i + 1) % CYCLE.length], losesTo: CYCLE[(i + CYCLE.length - 1) % CYCLE.length] };
}

export function typeSource(card: CardModel): string {
  const top = card.codex[0];
  if (!top) return "nenhuma linguagem";
  return card.type === "neutro" ? `${top.name}, sem tipo` : `vem de ${top.name}`;
}

export function typeWhy(card: CardModel): string {
  const m = matchup(card.type);
  if (!m) return "Sem linguagem com tipo, a carta é neutra: não tem vantagem nem desvantagem na batalha";
  return `O tipo vem da linguagem de maior nível no Codex. Na batalha, ${card.type} vence ${m.beats} e perde para ${m.losesTo}`;
}

export function stageIndex(card: CardModel): number {
  return STAGES.findIndex(([s]) => s === card.evolution.stage);
}

export function stageSource(card: CardModel): string {
  const { xp, nextStageXp } = card.evolution;
  const next = STAGES[stageIndex(card) + 1];
  return nextStageXp === null || !next ? `${n(xp)} xp, estágio máximo` : `${n(xp)} de ${n(nextStageXp)} xp para ${next[0]}`;
}

export function stageWhy(historyMissing: boolean): string {
  const base = "XP de todos os anos: commits, PRs × 5, reviews × 3, issues × 2, repositórios criados × 10 e 100 por ano de conta";
  return historyMissing ? `${base}. Os anos anteriores não vieram, então o XP pode estar abaixo do real` : base;
}

export function codexSource(e: CodexEntry): string {
  return count(e.repos, "repositório", "repositórios");
}

export function codexWhy(e: CodexEntry): string {
  const tail = e.id === null ? `. ${e.name} não está no catálogo, então não tem tipo` : "";
  return `${e.name} é a principal ou tem 20% do código em ${count(e.repos, "repositório", "repositórios")}. O nível sobe quando esse número dobra${tail}`;
}

export function problemCopy(code: LoadErrorCode, login: string, resetAt?: string): [string, string] {
  const at = resetAt ? new Date(resetAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) : null;
  switch (code) {
    case "USER_NOT_FOUND":
      return [`@${login} não existe no GitHub`, "Confira o login"];
    case "ORG_NOT_SUPPORTED":
      return [`@${login} é uma organização`, "Só pessoas têm carta"];
    case "RATE_LIMITED":
      return ["Limite do GitHub atingido", at ? `Tente depois das ${at} (UTC)` : "Tente mais tarde"];
    case "UPSTREAM":
      return ["GitHub indisponível", "Tente mais tarde"];
    case "BAD_TOKEN":
      return ["Sem acesso ao GitHub", "GITHUB_TOKEN recusado"];
    case "NO_TOKEN":
      return ["Sem acesso ao GitHub", "GITHUB_TOKEN ausente no servidor"];
    case "INVALID_LOGIN":
      return ["Login inválido", "Letras, números e hífen simples, até 39 caracteres"];
  }
}

export function readFailure(code: LoadErrorCode): string {
  switch (code) {
    case "USER_NOT_FOUND":
      return "não encontrado";
    case "ORG_NOT_SUPPORTED":
      return "organização";
    case "RATE_LIMITED":
      return "limite atingido";
    case "INVALID_LOGIN":
      return "login inválido";
    default:
      return "sem resposta";
  }
}

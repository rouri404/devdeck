import type { CodexEntry, ElementType } from "@/lib/types";

export const CYCLE: readonly Exclude<ElementType, "neutro">[] = [
  "metal", "corporativo", "mobile", "web", "script", "dados", "lambda",
];

export const ADVANTAGE_LINE: Record<Exclude<ElementType, "neutro">, string> = {
  metal: "performance atropela burocracia",
  corporativo: "o contrato de dez anos vence o app da semana",
  mobile: "app nativo passa na frente do PWA",
  web: "o navegador engole o one-liner",
  script: "um one-liner resolve o notebook inteiro",
  dados: "pragmatismo vence pureza",
  lambda: "abstração dobra o aço",
};

export function beats(a: ElementType, b: ElementType): boolean {
  if (a === "neutro" || b === "neutro") return false;
  return CYCLE[(CYCLE.indexOf(a) + 1) % CYCLE.length] === b;
}

export function typeOf(codex: CodexEntry[]): ElementType {
  return codex[0]?.type ?? "neutro";
}

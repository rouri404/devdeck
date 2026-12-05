import type { CodexEntry, ElementType } from "@/lib/types";

/** §4.3: cada tipo vence o seguinte, e o último vence o primeiro. Neutro fica fora. */
export const CYCLE: readonly Exclude<ElementType, "neutro">[] = [
  "metal", "corporativo", "mobile", "web", "script", "dados", "lambda",
];

/** Frase de efeito de cada vantagem: "<tipo> vence <seguinte>: <frase>". */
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

/** O tipo vem da primeira espécie do Codex (maior nível, depois mais bytes). */
export function typeOf(codex: CodexEntry[]): ElementType {
  return codex[0]?.type ?? "neutro";
}

import { STAT_ORDER, type GithubSnapshot, type StatKey, type Stats } from "@/lib/types";

const n = (v: number) => v.toLocaleString("pt-BR");
type Raw = Record<string, number>;

export const STAT_INFO: Record<StatKey, { label: string; move: string; desc: string; formula: (raw: Raw) => string }> = {
  poder: {
    label: "poder", move: "estrela cadente", desc: "Cada estrela nos repositórios vira dano",
    formula: (r) => `normLog(estrelas = ${n(r.S)}, ref 10.000)`,
  },
  constancia: {
    label: "constância", move: "ofensiva diária", desc: "Não deixa passar um dia sem contribuir",
    formula: (r) => `normLin(dias ativos no ano = ${n(r.AD365)}, ref 250)`,
  },
  velocidade: {
    label: "velocidade", move: "commit relâmpago", desc: "Empurra o código antes do café esfriar",
    formula: (r) => `normLog(commits no ano = ${n(r.C365)}, ref 2.000)`,
  },
  sinergia: {
    label: "sinergia", move: "review em equipe", desc: "Chama o time inteiro para o pull request",
    formula: (r) => `normLog(PRs ${n(r.PR365)} + reviews ${n(r.REV365)} + issues ${n(r.ISS365)} × 0,5, ref 500)`,
  },
  versatilidade: {
    label: "versatilidade", move: "troca de stack", desc: "Muda de linguagem no meio do turno",
    formula: (r) => `normLin(linguagens = ${n(r.L)}, ref 12)`,
  },
  carisma: {
    label: "carisma", move: "legião de seguidores", desc: "Todo mundo que deu follow entra na luta",
    formula: (r) => `normLog(seguidores = ${n(r.F)}, ref 10.000)`,
  },
};

export const moveCost = (v: number) => 1 + Math.min(2, Math.floor(v / 35));

export function topMoves(stats: Stats, count: number) {
  return [...STAT_ORDER]
    .sort((a, b) => stats[b] - stats[a] || STAT_ORDER.indexOf(a) - STAT_ORDER.indexOf(b))
    .slice(0, count)
    .map((stat) => ({ stat, value: stats[stat], cost: moveCost(stats[stat]), name: STAT_INFO[stat].move, desc: STAT_INFO[stat].desc }));
}

export function dexLine(s: Pick<GithubSnapshot, "createdAt" | "repoTotalCount">): string {
  const year = new Date(s.createdAt).getUTCFullYear();
  const repos = s.repoTotalCount === 1 ? "1 repositório público" : `${n(s.repoTotalCount)} repositórios públicos`;
  return `No GitHub desde ${year}, ${repos}`;
}

export function calendarHoles(calendar: GithubSnapshot["lastYear"]["calendar"]) {
  const days = calendar.map((d) => d.count > 0);
  const offset = calendar.length ? new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay() : 0;
  return { days, offset, active: days.filter(Boolean).length };
}

const SYMBOLS: Record<string, string> = {
  Python: "py", JavaScript: "js", TypeScript: "ts", Rust: "rs", Go: "go", C: "c", "C++": "c++", "C#": "c#", Java: "jv",
  Kotlin: "kt", Swift: "sw", Ruby: "rb", Shell: "sh", HTML: "htm", CSS: "css", SCSS: "scss", "Jupyter Notebook": "nb",
  Dockerfile: "dk", Haskell: "hs", Elixir: "ex", Erlang: "erl", Lua: "lua", Nix: "nix", Zig: "zig", Dart: "dt", PHP: "php",
  R: "r", SQL: "sql", Vue: "vue", Svelte: "sv", Scala: "sc", Clojure: "clj", OCaml: "ml", "F#": "f#", Elm: "elm", Perl: "pl",
  PowerShell: "ps", HCL: "hcl", MATLAB: "mat", Julia: "jl", "Objective-C": "objc", Groovy: "gy", Assembly: "asm",
};

export function speciesSymbol(name: string): string {
  return SYMBOLS[name] ?? (name.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toLowerCase() || "?");
}

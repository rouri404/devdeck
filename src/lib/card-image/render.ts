import { readFileSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { calendarHoles, moveCost, topMoves } from "@/lib/card/view";
import { CYCLE } from "@/lib/rules/element";
import { STAGES } from "@/lib/rules/evolution";
import type { CardModel, ElementType, StatKey } from "@/lib/types";

export const WIDTH = 400;
export const HEIGHT = 560;

type Lang = "pt" | "en";
type Theme = "dark" | "light";
export interface RenderOptions {
  theme: Theme;
  lang: Lang;
}

const FONT_DIR = path.join(process.cwd(), "src/lib/card-image/fonts");
let fonts: Parameters<typeof satori>[1]["fonts"] | null = null;
function loadFonts() {
  fonts ??= [
    { name: "Pilcrow", data: readFileSync(path.join(FONT_DIR, "pilcrow-400.ttf")), weight: 400, style: "normal" },
    { name: "Pilcrow", data: readFileSync(path.join(FONT_DIR, "pilcrow-500.ttf")), weight: 500, style: "normal" },
    { name: "Mono", data: readFileSync(path.join(FONT_DIR, "jetbrains-mono-500.ttf")), weight: 500, style: "normal" },
  ];
  return fonts;
}

const T = {
  pt: {
    stat: { poder: "poder", constancia: "constância", velocidade: "velocidade", sinergia: "sinergia", versatilidade: "versatilidade", carisma: "carisma" },
    move: { poder: "estrela cadente", constancia: "ofensiva diária", velocidade: "commit relâmpago", sinergia: "review em equipe", versatilidade: "troca de stack", carisma: "legião de seguidores" },
    rarity: { comum: "comum", rara: "rara", lendaria: "lendária" },
    type: { metal: "metal", corporativo: "corporativo", mobile: "mobile", web: "web", script: "script", dados: "dados", lambda: "lambda", neutro: "neutro" },
    evolved: (s: string) => `, evoluiu de ${s}`,
    since: (y: number, n: number) => `No GitHub desde ${y}, ${n} ${n === 1 ? "repositório público" : "repositórios públicos"}`,
    beats: "vence", loses: "perde para", level: "nv", empty: "Toda lenda começa com um git init", noLang: "nenhuma linguagem pública ainda",
    days: (n: number) => `${n} dias ativos no último ano`,
  },
  en: {
    stat: { poder: "power", constancia: "consistency", velocidade: "speed", sinergia: "synergy", versatilidade: "versatility", carisma: "charisma" },
    move: { poder: "shooting star", constancia: "daily streak", velocidade: "lightning commit", sinergia: "team review", versatilidade: "stack swap", carisma: "follower legion" },
    rarity: { comum: "common", rara: "rare", lendaria: "legendary" },
    type: { metal: "metal", corporativo: "corporate", mobile: "mobile", web: "web", script: "script", dados: "data", lambda: "lambda", neutro: "neutral" },
    evolved: (s: string) => `, evolved from ${s}`,
    since: (y: number, n: number) => `On GitHub since ${y}, ${n} public ${n === 1 ? "repository" : "repositories"}`,
    beats: "beats", loses: "loses to", level: "lv", empty: "Every legend starts with git init", noLang: "no public languages yet",
    days: (n: number) => `${n} active days in the last year`,
  },
} as const;

const TYPE_COLOR: Record<ElementType, string> = {
  metal: "#66768e", corporativo: "#8f6440", mobile: "#138a78", web: "#d99a06",
  script: "#578a26", dados: "#2c6bd8", lambda: "#c03c7c", neutro: "#a1977f",
};
const INK = "#0d2a7d";
const PAPER = "#f7f4ee";
const FOIL = "#d6a843";
const FRAME: Record<Theme, { bg: string; dot: string }> = {
  dark: { bg: "#12286e", dot: "rgba(255,255,255,0.22)" },
  light: { bg: "#dfe4ef", dot: "rgba(13,42,125,0.18)" },
};
const FRAME_W: Record<string, number> = { bit: 8, byte: 10, kilobyte: 12, megabyte: 14, gigabyte: 16, terabyte: 18 };

type Style = Record<string, string | number>;
interface El {
  type: string;
  props: { style?: Style; children?: Child | Child[]; [k: string]: unknown };
}
type Child = El | string | null | false;
const h = (type: string, style: Style, ...children: Child[]): El => ({
  type,
  props: { style: type === "div" ? { display: "flex", boxSizing: "border-box", ...style } : style, children: children.filter((c) => c !== null && c !== false) },
});
const img = (src: string, style: Style): El => ({ type: "img", props: { src, style, width: style.width, height: style.height } });

function frame(theme: Theme, stage: string, legendary: boolean, panel: (w: number, h: number) => El): El {
  const f = FRAME[theme];
  const w = FRAME_W[stage] ?? 10;
  const pad = legendary ? 3 : 0;
  return h(
    "div",
    {
      width: WIDTH, height: HEIGHT, padding: w, backgroundColor: f.bg,
      backgroundImage: `radial-gradient(circle at 2px 2px, ${f.dot} 1.2px, transparent 1.6px)`, backgroundSize: "8px 8px",
      fontFamily: "Pilcrow", color: INK, borderRadius: 12,
    },
    h(
      "div",
      { width: WIDTH - 2 * w, height: HEIGHT - 2 * w, padding: legendary ? 3 : 0, backgroundColor: legendary ? FOIL : "transparent", borderRadius: 4, overflow: "hidden" },
      panel(WIDTH - 2 * w - 2 * pad, HEIGHT - 2 * w - 2 * pad),
    ),
  );
}

const pips = (n: number, color: string, size = 8) =>
  h("div", { gap: 2, alignItems: "center" }, ...Array.from({ length: n }, () => h("div", { width: size, height: size, backgroundColor: color, borderRadius: 1 })));

function advantage(type: ElementType): [ElementType, ElementType] | null {
  if (type === "neutro") return null;
  const i = CYCLE.indexOf(type);
  return [CYCLE[(i + 1) % CYCLE.length], CYCLE[(i + CYCLE.length - 1) % CYCLE.length]];
}

export interface CardImageData {
  card: CardModel;
  createdYear: number;
  repoCount: number;
  calendar: { date: string; count: number }[];
}

export async function cardSvg(data: CardImageData, opts: RenderOptions & { avatar: string | null }): Promise<string> {
  const { card } = data;
  const t = T[opts.lang];
  const color = TYPE_COLOR[card.type];
  const stage = card.evolution.stage;
  const si = STAGES.findIndex(([s]) => s === stage);
  const tier = card.rarity.tier;
  const moves = topMoves(card.stats, 2);
  const adv = advantage(card.type);
  const holes = calendarHoles(data.calendar);
  const fw = FRAME_W[stage] ?? 10;
  const inner = WIDTH - 2 * fw - (tier === "lendaria" ? 6 : 0) - 32;
  const cells: (boolean | null)[] = [...Array<null>(holes.offset).fill(null), ...holes.days].slice(-53 * 7);
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const dot = Math.max(2, Math.floor(((inner + 1.5) / Math.max(weeks.length, 1) - 1.5) * 2) / 2);
  const order: StatKey[] = ["poder", "constancia", "velocidade", "sinergia", "versatilidade", "carisma"];

  const panel = (pw: number, ph: number) => h(
    "div",
    { width: pw, height: ph, flexDirection: "column", backgroundColor: PAPER, padding: "14px 16px 12px", borderRadius: 2, overflow: "hidden" },
    h(
      "div",
      { justifyContent: "space-between", alignItems: "center", fontSize: 12, color: "rgba(13,42,125,0.72)" },
      h("div", {}, `${stage}${si > 0 ? t.evolved(STAGES[si - 1][0]) : ""}`),
      h("div", { gap: 6, alignItems: "center" }, pips({ comum: 1, rara: 2, lendaria: 3 }[tier], INK, 9), t.rarity[tier]),
    ),
    h(
      "div",
      { justifyContent: "space-between", alignItems: "flex-end", marginTop: 6 },
      h("div", { fontSize: 22, fontWeight: 500, maxWidth: 270, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }, card.name ?? `@${card.login}`),
      h("div", { alignItems: "baseline", gap: 3 }, h("div", { fontSize: 32, fontWeight: 500, lineHeight: 1 }, String(card.ovr)), h("div", { fontSize: 12 }, "ovr")),
    ),
    h(
      "div",
      {
        marginTop: 10, height: 116, alignItems: "center", justifyContent: "center", position: "relative",
        backgroundColor: "rgba(13,42,125,0.06)",
        backgroundImage: `radial-gradient(circle at 6px 6px, ${color}55 1.6px, transparent 2px)`, backgroundSize: "12px 12px",
        ...(tier === "rara" ? { boxShadow: `inset 0 0 0 2px ${FOIL}` } : {}),
      },
      opts.avatar
        ? img(opts.avatar, { width: 88, height: 88, borderRadius: 4, border: `2px solid ${PAPER}` })
        : h("div", { width: 88, height: 88, backgroundColor: color, opacity: 0.5, borderRadius: 4 }),
    ),
    h(
      "div",
      { justifyContent: "space-between", marginTop: 8, padding: "5px 8px", backgroundColor: "rgba(13,42,125,0.07)", fontSize: 11, color: "rgba(13,42,125,0.78)" },
      h("div", { maxWidth: 270 }, card.flags.emptyProfile ? t.empty : t.since(data.createdYear, data.repoCount)),
      h("div", { fontFamily: "Mono" }, `nº ${card.serial.slice(1)}`),
    ),
    h(
      "div",
      { flexDirection: "column", gap: 6, marginTop: 12 },
      ...moves.map((m) =>
        h(
          "div",
          { alignItems: "center", gap: 8 },
          pips(moveCost(m.value), color, 10),
          h("div", { flex: 1, fontSize: 15, fontWeight: 500 }, t.move[m.stat]),
          h("div", { fontSize: 18, fontWeight: 500 }, String(m.value)),
        ),
      ),
    ),
    h(
      "div",
      { flexWrap: "wrap", marginTop: 12, rowGap: 4, fontSize: 11 },
      ...order.map((s) =>
        h(
          "div",
          { width: Math.floor(inner / 3), justifyContent: "space-between", paddingRight: 12 },
          h("div", { color: "rgba(13,42,125,0.78)" }, t.stat[s]),
          h("div", { fontFamily: "Mono" }, String(card.stats[s])),
        ),
      ),
    ),
    h(
      "div",
      { gap: 12, marginTop: 10, fontSize: 11, alignItems: "center" },
      ...(card.codex.length === 0
        ? [h("div", { color: "rgba(13,42,125,0.6)" }, t.noLang)]
        : card.codex.slice(0, 3).map((e) =>
            h(
              "div",
              { alignItems: "center", gap: 4 },
              h("div", { width: 7, height: 7, backgroundColor: TYPE_COLOR[e.type], borderRadius: 1 }),
              h("div", {}, e.name.length > 14 ? `${e.name.slice(0, 13)}…` : e.name),
              h("div", { color: "rgba(13,42,125,0.55)" }, `${t.level} ${e.level}`),
            ),
          )),
    ),
    h(
      "div",
      { flexDirection: "column", gap: 4, marginTop: "auto" },
      h(
        "div",
        { gap: 1.5 },
        ...weeks.map((week) =>
          h("div", { flexDirection: "column", gap: 1.5 }, ...week.map((on) => h("div", { width: dot, height: dot, borderRadius: 1, backgroundColor: on === null ? "transparent" : on ? INK : "rgba(13,42,125,0.1)" }))),
        ),
      ),
      h("div", { fontSize: 10, fontFamily: "Mono", color: "rgba(13,42,125,0.6)" }, t.days(holes.active)),
    ),
    h(
      "div",
      { justifyContent: "space-between", alignItems: "center", fontSize: 11, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(13,42,125,0.14)" },
      h("div", { alignItems: "center", gap: 5 }, h("div", { width: 9, height: 9, backgroundColor: color, borderRadius: 1 }), t.type[card.type]),
      adv ? h("div", {}, `${t.beats} ${t.type[adv[0]]}`) : null,
      adv ? h("div", {}, `${t.loses} ${t.type[adv[1]]}`) : null,
      h("div", { fontFamily: "Mono", fontSize: 10, color: "rgba(13,42,125,0.6)" }, `@${card.login}`),
    ),
  );
  return satori(frame(opts.theme, stage, tier === "lendaria", panel) as never, { width: WIDTH, height: HEIGHT, fonts: loadFonts() });
}

const ERR = {
  pt: {
    USER_NOT_FOUND: (l: string) => [`@${l} não existe`, "Não encontramos esse usuário no GitHub. Confira o login no link da imagem"],
    ORG_NOT_SUPPORTED: (l: string) => [`@${l} é uma organização`, "Organizações ainda não têm carta. Use o login de uma pessoa"],
    QUEUED: () => ["Carta na fila", "O GitHub limitou as consultas por agora. A carta aparece aqui em alguns minutos"],
    UPSTREAM_ERROR: () => ["GitHub fora do ar", "Não foi possível falar com o GitHub agora. A carta volta sozinha"],
    INVALID_LOGIN: () => ["Login inválido", "Use só letras, números e hífens, como no GitHub"],
  },
  en: {
    USER_NOT_FOUND: (l: string) => [`@${l} does not exist`, "We could not find this user on GitHub. Check the login in the image link"],
    ORG_NOT_SUPPORTED: (l: string) => [`@${l} is an organization`, "Organizations do not get cards yet. Use a person's login"],
    QUEUED: () => ["Card in the queue", "GitHub is limiting requests right now. The card shows up here in a few minutes"],
    UPSTREAM_ERROR: () => ["GitHub is down", "We could not reach GitHub right now. The card comes back on its own"],
    INVALID_LOGIN: () => ["Invalid login", "Use only letters, numbers and hyphens, like on GitHub"],
  },
} as const;
export type ImageErrorCode = keyof (typeof ERR)["pt"];

export async function errorSvg(code: ImageErrorCode, login: string, opts: RenderOptions): Promise<string> {
  const [title, text] = ERR[opts.lang][code](login);
  const panel = (pw: number, ph: number) => h(
    "div",
    { width: pw, height: ph, flexDirection: "column", justifyContent: "center", gap: 12, backgroundColor: PAPER, padding: 32 },
    h("div", { fontSize: 13, fontFamily: "Mono", color: "rgba(13,42,125,0.6)" }, "devdeck"),
    h("div", { fontSize: 26, fontWeight: 500, lineHeight: 1.15 }, title),
    h("div", { fontSize: 15, lineHeight: 1.45, color: "rgba(13,42,125,0.78)" }, text),
  );
  return satori(frame(opts.theme, "bit", false, panel) as never, { width: WIDTH, height: HEIGHT, fonts: loadFonts() });
}

export function svgToPng(svg: string, scale: 1 | 2): Uint8Array {
  return new Resvg(svg, { fitTo: { mode: "zoom", value: scale }, font: { loadSystemFonts: false } }).render().asPng();
}

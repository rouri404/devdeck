import { readFileSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { moveCost, topMoves } from "@/lib/card/view";
import { CYCLE } from "@/lib/rules/element";
import { STAGES } from "@/lib/rules/evolution";
import type { CardModel, ElementType, StatKey } from "@/lib/types";
import { EMBLEM, TYPE_COLOR, mixHex } from "@/lib/card/palette";
import { dioramaFor } from "@/lib/card/diorama";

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

const PAPER = "#f7f4ee";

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

function frame(theme: Theme, panel: (w: number, h: number) => El): El {
  const tc = TYPE_COLOR.neutro;
  const w = 12;
  return h(
    "div",
    { width: WIDTH, height: HEIGHT, padding: w, borderRadius: 22, fontFamily: "Pilcrow", color: mixHex(tc, "#10142c", 0.66),
      backgroundImage: `linear-gradient(150deg, ${mixHex(tc, "#ffffff", 0.3)}, ${theme === "dark" ? mixHex(tc, "#10142c", 0.18) : tc} 45%, ${mixHex(tc, "#10142c", 0.3)})` },
    h("div", { width: WIDTH - 2 * w, height: HEIGHT - 2 * w, borderRadius: 13, overflow: "hidden" }, panel(WIDTH - 2 * w, HEIGHT - 2 * w)),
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

const b64 = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
const emblem = (type: ElementType, size: number, bg: string) =>
  h("div", { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: "center", justifyContent: "center" },
    img(b64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${EMBLEM[type]}</svg>`), { width: size * 0.58, height: size * 0.58 }));
const tri = (up: boolean) =>
  img(b64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 7"><path d="${up ? "M4 0L8 7H0Z" : "M0 0H8L4 7Z"}" fill="${up ? "#1f8a4c" : "#b3403a"}"/></svg>`), { width: 8, height: 7 });
const CARD_FRAME: Record<string, number> = { bit: 10, byte: 10, kilobyte: 14, megabyte: 14, gigabyte: 18, terabyte: 18 };

export async function cardSvg(data: CardImageData, opts: RenderOptions & { avatar: string | null }): Promise<string> {
  const { card } = data;
  const t = T[opts.lang];
  const stage = card.evolution.stage;
  const si = STAGES.findIndex(([s]) => s === stage);
  const tier = card.rarity.tier;
  const legendary = tier === "lendaria";
  const type: ElementType = si === 0 ? "neutro" : card.type;
  const tc = TYPE_COLOR[type];
  const deep = mixHex(tc, "#10142c", 0.18);
  const ink = mixHex(tc, "#10142c", 0.66);
  const soft = (a: number) => mixHex(ink, mixHex(tc, "#fdfbf7", 0.91), 1 - a);
  const moves = topMoves(card.stats, 2);
  const adv = advantage(card.type);
  const fw = CARD_FRAME[stage] ?? 10;
  const order: StatKey[] = ["poder", "constancia", "velocidade", "sinergia", "versatilidade", "carisma"];
  const diorama = dioramaFor(card);
  const gold = "linear-gradient(100deg, #b8862b, #f6d77c 45%, #fff1bf 60%, #c99a35)";
  const frameBg = legendary ? "linear-gradient(135deg, #b8862b, #f6d77c 30%, #fff1bf 45%, #c99a35 65%, #f2c14e)"
    : `linear-gradient(150deg, ${mixHex(tc, "#ffffff", 0.3)}, ${opts.theme === "dark" ? deep : tc} 45%, ${mixHex(tc, "#10142c", 0.3)})`;
  const tint = mixHex(tc, "#fdfbf7", 0.91);
  const pw = WIDTH - 2 * fw;

  const root = h(
    "div",
    { width: WIDTH, height: HEIGHT, padding: fw, backgroundImage: frameBg, borderRadius: 22, fontFamily: "Pilcrow", color: ink },
    h(
      "div",
      { width: pw, height: HEIGHT - 2 * fw, flexDirection: "column", padding: "12px 18px 14px", borderRadius: 13, overflow: "hidden",
        backgroundImage: `linear-gradient(180deg, ${tint}, ${mixHex(tc, "#f4f0e8", 0.95)})`,
        border: legendary ? "2px solid #c99a35" : `1px solid ${mixHex(tc, tint, 0.55)}` },
      h(
        "div",
        { justifyContent: "space-between", alignItems: "center", fontSize: 13 },
        h("div", { alignItems: "center", gap: 7 },
          h("div", { padding: "1px 9px", borderRadius: 7, backgroundColor: deep, color: "#fff", fontWeight: 500 }, stage),
          si > 0 ? h("div", { color: soft(0.6) }, t.evolved(STAGES[si - 1][0]).replace(/^, /, "")) : null),
        h("div", { gap: 6, alignItems: "center", color: soft(0.8) }, pips({ comum: 1, rara: 2, lendaria: 3 }[tier], ink, 9), t.rarity[tier]),
      ),
      h(
        "div",
        { marginTop: 8, marginLeft: -18, marginRight: -18, padding: "7px 18px", alignItems: "center", gap: 10,
          backgroundImage: legendary ? gold : `linear-gradient(100deg, ${deep}, ${tc})`, color: legendary ? "#2a1d05" : "#fff" },
        opts.avatar ? img(opts.avatar, { width: 30, height: 30, borderRadius: 15, border: "2px solid rgba(255,255,255,0.9)" }) : null,
        h("div", { flex: 1, fontSize: 25, fontWeight: 500, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }, card.name ?? `@${card.login}`),
        h("div", { alignItems: "baseline", gap: 4 }, h("div", { fontSize: 12, opacity: 0.8 }, "ovr"), h("div", { fontSize: 34, fontWeight: 500, lineHeight: 1 }, String(card.ovr))),
      ),
      h(
        "div",
        { marginTop: legendary ? 0 : 10, marginLeft: legendary ? -18 : 0, marginRight: legendary ? -18 : 0, height: legendary ? 240 : 226,
          borderRadius: legendary ? 0 : 11, position: "relative", alignItems: "center", justifyContent: "center",
          backgroundImage: legendary
            ? "radial-gradient(circle at 50% 55%, #fff6d6 0%, #f6d77c 45%, #c99a35 100%)"
            : `radial-gradient(circle at 50% 42%, rgba(255,255,255,0.75), rgba(255,255,255,0) 55%), linear-gradient(180deg, ${mixHex(tc, "#f7f4ee", 0.54)}, ${mixHex(tc, "#f7f4ee", 0.86)})`,
          border: legendary ? "none" : `1px solid ${mixHex(tc, tint, 0.45)}` },
        img(b64(diorama), { width: 260, height: 208, marginTop: 6 }),
        h("div", { position: "absolute", top: 10, right: 10, borderRadius: 18, border: "2px solid rgba(255,255,255,0.85)" }, emblem(card.type, 30, deep)),
      ),
      h(
        "div",
        { justifyContent: "space-between", marginTop: 10, padding: "6px 11px", borderRadius: 9, backgroundColor: mixHex(tint, tc, 0.13), fontSize: 12, color: soft(0.75) },
        h("div", { maxWidth: 270 }, card.flags.emptyProfile ? t.empty : t.since(data.createdYear, data.repoCount)),
        h("div", { fontFamily: "Mono" }, `nº ${card.serial.slice(1)}`),
      ),
      h(
        "div",
        { flexDirection: "column", marginTop: 8 },
        ...moves.map((m, i) =>
          h(
            "div",
            { alignItems: "center", gap: 9, padding: "5px 0", borderTop: i ? `1px dashed ${soft(0.2)}` : "none" },
            pips(moveCost(m.value), tc, 11),
            h("div", { flex: 1, fontSize: 17, fontWeight: 500 }, t.move[m.stat]),
            h("div", { fontSize: 24, fontWeight: 500, color: ink }, String(m.value)),
          ),
        ),
      ),
      h(
        "div",
        { flexWrap: "wrap", marginTop: 6, rowGap: 3, fontSize: 12 },
        ...order.map((s) =>
          h(
            "div",
            { width: Math.floor((pw - 40) / 3), justifyContent: "space-between", paddingRight: 14 },
            h("div", { color: soft(0.72) }, t.stat[s]),
            h("div", { fontWeight: 500 }, String(card.stats[s])),
          ),
        ),
      ),
      h(
        "div",
        { marginTop: "auto", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", borderRadius: 9, backgroundColor: mixHex(tint, tc, 0.13), fontSize: 12 },
        h("div", { alignItems: "center", gap: 6, fontWeight: 500 }, emblem(type, 18, deep), t.type[type]),
        adv ? h("div", { alignItems: "center", gap: 5, color: soft(0.75) }, tri(true), `${t.beats} ${t.type[adv[0]]}`) : null,
        adv ? h("div", { alignItems: "center", gap: 5, color: soft(0.75) }, tri(false), `${t.loses} ${t.type[adv[1]]}`) : null,
      ),
    ),
  );
  return satori(root as never, { width: WIDTH, height: HEIGHT, fonts: loadFonts() });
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
    h("div", { fontSize: 13, fontFamily: "Mono", opacity: 0.6 }, "devdeck"),
    h("div", { fontSize: 26, fontWeight: 500, lineHeight: 1.15 }, title),
    h("div", { fontSize: 15, lineHeight: 1.45, opacity: 0.8 }, text),
  );
  return satori(frame(opts.theme, panel) as never, { width: WIDTH, height: HEIGHT, fonts: loadFonts() });
}

export function svgToPng(svg: string, scale: 1 | 2): Uint8Array {
  return new Resvg(svg, { fitTo: { mode: "zoom", value: scale }, font: { loadSystemFonts: false } }).render().asPng();
}

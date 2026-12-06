import type { CardModel, ElementType, RarityTier } from "@/lib/types";
import { STAGES } from "@/lib/rules/evolution";
import { TYPE_COLOR, mixHex } from "@/lib/card/palette";

export interface DioramaInput {
  seed: string;
  type: ElementType;
  stage: number;
  tier: RarityTier;
  activity: number;
  langs: { color: string | null | undefined; level: number }[];
}

const GRID = [3, 3, 3, 4, 4, 5];
const MAX_BUILDINGS = [0, 1, 2, 3, 4, 5];
const INK = "#1b2452";
const LIT = "#fff3c4";
const GOLD = "#f2c14e";

type Pt = [number, number];

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isHex = (c: unknown): c is string => typeof c === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);
const f = (n: number) => (Math.round(n * 10) / 10).toString();
const num = (n: unknown, lo: number, hi: number, fallback: number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;
};

function luminance(hex: string) {
  const h = hex.length === 4 ? hex.slice(1).split("").map((c) => c + c).join("") : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

const path = (pts: Pt[], fill: string, extra = "") => `<path d="M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z" fill="${fill}"${extra}/>`;

export function dioramaSvg(input: DioramaInput): string {
  const stage = Math.round(num(input.stage, 0, 5, 0));
  const act = num(input.activity, 0, 99, 0);
  const type: ElementType = input.type in TYPE_COLOR ? input.type : "neutro";
  const tc = TYPE_COLOR[type];
  const r = rng(hash(`${input.seed}:${type}`));
  const N = GRID[stage];
  const u = 88 / N;
  const T = 7;
  const Y0 = 154 - N * u - T;
  const P = (x: number, y: number, z: number): Pt => [100 + (x - y) * u, Y0 + ((x + y) * u) / 2 - z];
  const stroke = (c: string) => ` stroke="${c}" stroke-width="1"`;

  const box = (x0: number, y0: number, x1: number, y1: number, z0: number, h: number, c: string) => {
    const line = stroke(mixHex(c, "#10142c", 0.6));
    return path([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], c, line)
      + path([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], mixHex(c, "#10142c", 0.22), line)
      + path([P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], mixHex(c, "#ffffff", 0.35), line);
  };

  const parts: string[] = [];
  const edge = mixHex(tc, "#10142c", 0.45);
  parts.push(
    path([P(0, N, 0), P(N, N, 0), P(N, N, -T), P(0, N, -T)], mixHex(tc, "#fdfbf7", 0.45), stroke(edge)),
    path([P(N, 0, 0), P(N, N, 0), P(N, N, -T), P(N, 0, -T)], mixHex(tc, "#10142c", 0.08), stroke(edge)),
    path([P(0, 0, 0), P(N, 0, 0), P(N, N, 0), P(0, N, 0)], mixHex(tc, "#fdfbf7", 0.8), stroke(edge)),
  );
  const grid = Array.from({ length: N - 1 }, (_, i) => [P(i + 1, 0, 0), P(i + 1, N, 0), P(0, i + 1, 0), P(N, i + 1, 0)])
    .map(([a, b, c, d]) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}M${f(c[0])} ${f(c[1])}L${f(d[0])} ${f(d[1])}`).join("");
  if (grid) parts.push(`<path d="${grid}" stroke="${edge}" stroke-opacity=".18" stroke-width="1" fill="none"/>`);

  const tiles: Pt[] = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) tiles.push([x, y]);
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  const langs = input.langs
    .map((l) => ({ color: isHex(l.color) ? (luminance(l.color) < 0.22 ? mixHex(l.color, "#ffffff", 0.35) : l.color) : tc, level: Math.round(num(l.level, 1, 6, 1)) }))
    .sort((a, b) => b.level - a.level);
  const count = stage === 0 ? 0 : Math.max(1, Math.min(MAX_BUILDINGS[stage], langs.length));
  const blds = langs.length ? langs.slice(0, count) : [{ color: tc, level: 1 }];
  const spots = tiles.slice(0, count).sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  const items: { d: number; svg: string }[] = [];

  spots.forEach(([x, y], i) => {
    const { color: c, level } = blds[i];
    const H = 10 + 8 * level;
    const [x0, y0, x1, y1] = [x + 0.14, y + 0.14, x + 0.86, y + 0.86];
    let svg = box(x0, y0, x1, y1, 0, H, c);
    const dark = mixHex(c, "#10142c", 0.32);
    const win = (q: (s: number, z: number) => Pt) => {
      let w = "";
      for (let z = 6; z + 5 <= H - 4; z += 9) for (const s of [0.2, 0.58]) {
        w += path([q(s, z), q(s + 0.22, z), q(s + 0.22, z + 4.5), q(s, z + 4.5)], r() < 0.2 + (0.6 * act) / 99 ? LIT : dark);
      }
      return w;
    };
    svg += win((s, z) => P(x0 + s * (x1 - x0), y1, z)) + win((s, z) => P(x1, y0 + s * (y1 - y0), z));
    if (i === 0) {
      const [cx, cy] = P(x + 0.5, y + 0.5, H);
      const light = mixHex(c, "#ffffff", 0.55);
      const roof: Record<ElementType, () => string> = {
        metal: () => `<path d="M${f(cx)} ${f(cy)}V${f(cy - 16)}" stroke="${INK}" stroke-width="2"/><circle cx="${f(cx)}" cy="${f(cy - 18)}" r="3" fill="${GOLD}"${stroke(INK)}/>`,
        corporativo: () => box(x + 0.28, y + 0.28, x + 0.72, y + 0.72, H, 12, mixHex(c, "#10142c", 0.12)),
        mobile: () => `<path d="M${f(cx)} ${f(cy)}V${f(cy - 7)}" stroke="${INK}" stroke-width="1.5"/><ellipse cx="${f(cx)}" cy="${f(cy - 10)}" rx="7" ry="3.5" transform="rotate(-20 ${f(cx)} ${f(cy - 10)})" fill="${light}"${stroke(INK)}/>`,
        web: () => {
          const rx = u * 0.42;
          return `<path d="M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(rx * 0.95)} 0 0 1 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(rx * 0.5)} 0 0 1 ${f(cx - rx)} ${f(cy)}Z" fill="${light}"${stroke(mixHex(c, "#10142c", 0.6))}/>`;
        },
        script: () => box(x + 0.55, y + 0.2, x + 0.75, y + 0.4, H, 9, mixHex(c, "#10142c", 0.2))
          + [[0, 0, 2.6], [3, -6, 3.2], [7, -13, 3.8]].map(([dx, dy, rr]) => {
            const [sx, sy] = P(x + 0.65, y + 0.3, H + 13);
            return `<circle cx="${f(sx + dx)}" cy="${f(sy + dy)}" r="${rr}" fill="#ffffff" fill-opacity=".8"${stroke(mixHex(c, "#10142c", 0.3))}/>`;
          }).join(""),
        dados: () => {
          const rx = u * 0.3, ry = rx * 0.5, h = 10;
          return `<path d="M${f(cx - rx)} ${f(cy)}V${f(cy - h)}A${f(rx)} ${f(ry)} 0 0 1 ${f(cx + rx)} ${f(cy - h)}V${f(cy)}A${f(rx)} ${f(ry)} 0 0 1 ${f(cx - rx)} ${f(cy)}Z" fill="${light}"${stroke(INK)}/>`
            + `<ellipse cx="${f(cx)}" cy="${f(cy - h)}" rx="${f(rx)}" ry="${f(ry)}" fill="#ffffff"${stroke(INK)}/>`;
        },
        lambda: () => {
          const apex = P(x + 0.5, y + 0.5, H + 16);
          const line = stroke(mixHex(c, "#10142c", 0.6));
          return path([P(x0, y1, H), P(x1, y1, H), apex], mixHex(c, "#ffffff", 0.2), line) + path([P(x1, y0, H), P(x1, y1, H), apex], mixHex(c, "#10142c", 0.1), line);
        },
        neutro: () => box(x + 0.38, y + 0.38, x + 0.62, y + 0.62, H, 6, "#c9c2b4"),
      };
      svg += `<g data-part="roof" data-type="${type}">${roof[type]()}</g>`;
      if (input.tier === "lendaria") {
        const [fx, fy] = P(x0 + 0.12, y0 + 0.12, H);
        svg += `<g data-part="flag"><path d="M${f(fx)} ${f(fy)}V${f(fy - 24)}" stroke="${INK}" stroke-width="1.5"/>`
          + `<path d="M${f(fx)} ${f(fy - 24)}L${f(fx + 14)} ${f(fy - 19.5)}L${f(fx)} ${f(fy - 15)}Z" fill="${GOLD}"${stroke(INK)}/></g>`;
      }
    }
    items.push({ d: x + y, svg: `<g data-part="building" data-h="${H}">${svg}</g>` });
  });

  if (stage === 0) {
    const [x, y] = tiles[0];
    const corners = [P(x + 0.1, y + 0.1, 0), P(x + 0.9, y + 0.1, 0), P(x + 0.9, y + 0.9, 0), P(x + 0.1, y + 0.9, 0)];
    const [sx, sy] = P(x + 0.8, y + 0.2, 0);
    items.push({
      d: x + y,
      svg: `<g data-part="plot">${path(corners, "none", ` stroke="${edge}" stroke-width="1.2" stroke-dasharray="3 3"`)}${box(x + 0.3, y + 0.35, x + 0.65, y + 0.7, 0, 10, "#c8955a")}`
        + `<path d="M${f(sx)} ${f(sy)}V${f(sy - 20)}" stroke="${INK}" stroke-width="1.5"/>`
        + `<rect x="${f(sx - 9)}" y="${f(sy - 26)}" width="18" height="9" rx="1.5" fill="${GOLD}"${stroke(INK)}/>`
        + `<path d="M${f(sx - 5)} ${f(sy - 17)}L${f(sx - 1)} ${f(sy - 26)}M${f(sx + 2)} ${f(sy - 17)}L${f(sx + 6)} ${f(sy - 26)}" stroke="${INK}" stroke-width="1.5"/></g>`,
    });
  }

  const free = tiles.slice(Math.max(count, stage === 0 ? 1 : 0));
  const trees = Math.min(free.length, 1 + Math.floor(r() * 3));
  free.slice(0, trees).forEach(([x, y]) => {
    const [tx, ty] = P(x + 0.5, y + 0.5, 0);
    const rr = Math.max(4, u * 0.24);
    items.push({
      d: x + y,
      svg: `<path d="M${f(tx)} ${f(ty)}V${f(ty - 7)}" stroke="#7a5230" stroke-width="2"/>`
        + `<circle cx="${f(tx)}" cy="${f(ty - 7 - rr)}" r="${f(rr)}" fill="#5fae4a" stroke="#2f6b2a" stroke-width="1"/>`
        + `<circle cx="${f(tx - rr * 0.35)}" cy="${f(ty - 7 - rr * 1.35)}" r="${f(rr * 0.3)}" fill="#8fd16f"/>`,
    });
  });

  items.sort((a, b) => a.d - b.d).forEach((it) => parts.push(it.svg));

  if (stage >= 4) {
    const stars = Array.from({ length: 3 + (stage - 4) * 2 }, () => {
      const x = 16 + r() * 168, y = 8 + r() * 34, s = 3 + r() * 3;
      return `<path d="M${f(x)} ${f(y - s)}Q${f(x)} ${f(y)} ${f(x + s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + s)}Q${f(x)} ${f(y)} ${f(x - s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - s)}Z" fill="${GOLD}"/>`;
    });
    parts.push(`<g data-part="sparkles">${stars.join("")}</g>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" class="diorama" viewBox="0 0 200 160" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round">${parts.join("")}</g></svg>`;
}

export function dioramaFor(card: CardModel): string {
  return dioramaSvg({
    seed: card.login,
    type: card.type,
    stage: STAGES.findIndex(([s]) => s === card.evolution.stage),
    tier: card.rarity.tier,
    activity: card.stats.constancia,
    langs: card.codex.map((e) => ({ color: e.color, level: e.level })),
  });
}

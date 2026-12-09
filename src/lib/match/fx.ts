export const ZONES = ["table", "seat-a", "seat-b", "slot-a", "slot-b", "center"] as const;
export type Zone = (typeof ZONES)[number];
export const EMOJIS = ["👏", "🔥", "😂", "😱", "🐛"] as const;
export type Emoji = (typeof EMOJIS)[number];
export type Spot = { z: Zone; x: number; y: number };
export type FxMsg = (Spot & { k: "move" | "click" }) | (Spot & { k: "emoji"; e: Emoji });
type Rect = { left: number; top: number; width: number; height: number };

const round = (n: number) => Math.round(n * 1000) / 1000;

// Cada jogador se vê embaixo: só a mesa inteira precisa ser espelhada, as outras zonas já são de um lado.
const flip = (z: Zone, y: number, bottom: "a" | "b") => (z === "table" && bottom === "b" ? 1 - y : y);

export function spotOf(zones: [Zone, Rect][], px: number, py: number, bottom: "a" | "b"): Spot | null {
  const hit = zones
    .filter(([, r]) => r.width > 0 && r.height > 0 && px >= r.left && px <= r.left + r.width && py >= r.top && py <= r.top + r.height)
    .sort(([, a], [, b]) => a.width * a.height - b.width * b.height)[0];
  if (!hit) return null;
  const [z, r] = hit;
  return { z, x: round((px - r.left) / r.width), y: round(flip(z, (py - r.top) / r.height, bottom)) };
}

export function pointIn(r: Rect, s: Spot, bottom: "a" | "b") {
  return { x: r.left + s.x * r.width, y: r.top + flip(s.z, s.y, bottom) * r.height };
}

const unit = (n: unknown): n is number => typeof n === "number" && n >= 0 && n <= 1;

export function parseFx(raw: unknown): FxMsg | null {
  let m = raw;
  if (typeof m === "string") {
    try {
      m = JSON.parse(m);
    } catch {
      return null;
    }
  }
  if (!m || typeof m !== "object") return null;
  const { k, z, x, y, e } = m as Record<string, unknown>;
  if (!ZONES.includes(z as Zone) || !unit(x) || !unit(y)) return null;
  const spot = { z: z as Zone, x, y };
  if (k === "move" || k === "click") return { k, ...spot };
  if (k === "emoji" && EMOJIS.includes(e as Emoji)) return { k, ...spot, e: e as Emoji };
  return null;
}

const WAIT = { click: [400, 400], emoji: [1500, 3000] };

export function createGate(now: () => number = Date.now) {
  const last = new Map<string, number>();
  return (who: string, kind: "click" | "emoji", player: boolean) => {
    const key = `${kind}:${who}`;
    const t = now();
    if (t - (last.get(key) ?? -Infinity) < WAIT[kind][player ? 0 : 1]) return false;
    last.set(key, t);
    return true;
  };
}

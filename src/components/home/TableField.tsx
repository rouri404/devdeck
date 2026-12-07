"use client";

import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from "react";
import { prefersReduced } from "@/components/battle/fx";

export interface Wave {
  x: number;
  y: number;
  power: number;
  text?: string;
  reach?: number;
  gold?: boolean;
}

export interface TableFieldHandle {
  wave: (w: Wave) => void;
  waveFrom: (el: Element | null, power: number, opts?: Omit<Wave, "x" | "y" | "power">) => void;
}

const REST = "........:::::/=";
const RAMP = ".:/=<>{}#";

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const smooth = (k: number) => {
  const t = Math.min(1, Math.max(0, k));
  return t * t * (3 - 2 * t);
};

type Live = Wave & { t0: number; life: number; speed: number };
type Cell = { x: number; y: number; i: number; j: number; v: number; w: number; g: number };

export function TableField({
  seed,
  focus,
  clear,
  ref,
}: {
  seed: string;
  focus: RefObject<HTMLElement | null>;
  clear?: RefObject<HTMLElement | null>;
  ref?: Ref<TableFieldHandle>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wave = useRef<(w: Wave) => void>(() => {});

  useImperativeHandle(
    ref,
    () => ({
      wave: (w) => wave.current(w),
      waveFrom: (el, power, opts) => {
        const c = canvasRef.current;
        if (!c || !el) return;
        const a = c.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        wave.current({ x: b.left + b.width / 2 - a.left, y: b.top + b.height / 2 - a.top, power, ...opts });
      },
    }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let W = 0, H = 0, dpr = 1, cell = 14, raf = 0, seen = true;
    let cells: Cell[] = [];
    let base: HTMLCanvasElement | null = null;
    let live: Live[] = [];
    const font = () => `500 ${cell - 3}px "JetBrains Mono", monospace`;

    function build() {
      if (!canvas || !ctx) return;
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      if (!W || !H) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      cell = W < 640 ? 12 : 14;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const f = focus.current?.getBoundingClientRect();
      const fx = f ? f.left + f.width / 2 - r.left : W / 2;
      const fy = f ? f.top + f.height / 2 - r.top : H / 2;
      const rx = Math.max(260, (f?.width ?? W / 2) * 0.72), ry = Math.max(240, (f?.height ?? H / 2) * 0.86);
      const q = clear?.current?.getBoundingClientRect();
      const hole = q ? { l: q.left - r.left, r: q.right - r.left, t: q.top - r.top, b: q.bottom - r.top } : null;
      let s = hash(seed) || 1;
      const rnd = () => {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        return (s >>> 0) / 4294967296;
      };
      cells = [];
      const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = (i + 0.5) * cell, y = (j + 0.5) * cell;
          const d = Math.hypot((x - fx) / rx, (y - fy) / ry);
          const gap = hole ? Math.hypot(Math.max(hole.l - x, 0, x - hole.r), Math.max(hole.t - y, 0, y - hole.b)) : Infinity;
          const keep = smooth((gap - 12) / 64);
          const w = smooth((2.6 - d) / 1.6) * keep;
          const g = rnd();
          if (w > 0) cells.push({ x, y, i, j, v: smooth((1.25 - d) / 0.8) * keep, w, g });
        }
      base = document.createElement("canvas");
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext("2d");
      if (b) {
        b.scale(dpr, dpr);
        b.font = font();
        b.textAlign = "center";
        b.textBaseline = "middle";
        for (const c of cells) {
          const a = (0.045 + 0.06 * c.g) * Math.max(c.v, 0.3 * c.w);
          if (a < 0.006) continue;
          b.fillStyle = `rgb(240 238 232 / ${a.toFixed(3)})`;
          b.fillText(REST[Math.floor(c.g * REST.length)], c.x, c.y);
        }
      }
      paint(performance.now());
    }

    function paint(now: number) {
      if (!canvas || !ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (base) ctx.drawImage(base, 0, 0);
      live = live.filter((p) => now - p.t0 < p.life);
      if (live.length) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.font = font();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const c of cells) {
          let k = 0, ch = "", gold = false;
          for (const p of live) {
            const t = now - p.t0;
            const d = Math.hypot(c.x - p.x, c.y - p.y);
            const off = d - (p.speed * t) / 1000;
            if (off > 50 || off < (p.text ? -150 : -90)) continue;
            const band = Math.exp(-(off * off) / (off > 0 ? 200 : p.text ? 2400 : 900));
            const e = p.power * band * (1 - t / p.life);
            if (e > k) {
              k = e;
              ch = p.text ? p.text[(c.i + c.j * 3) % p.text.length] : "";
              gold = !!p.gold;
            }
          }
          k *= c.w;
          if (k < 0.05) continue;
          ctx.fillStyle = `rgb(${gold ? "242 193 78" : "239 229 207"} / ${Math.min(ch ? 0.95 : 0.85, k * (ch ? 1 : 0.8)).toFixed(3)})`;
          ctx.fillText(ch || RAMP[Math.min(RAMP.length - 1, Math.floor((k * 0.8 + c.g * 0.2) * RAMP.length))], c.x, c.y);
        }
      }
      raf = live.length ? requestAnimationFrame(paint) : 0;
    }

    function halt() {
      live = [];
      cancelAnimationFrame(raf);
      raf = 0;
      paint(performance.now());
    }

    wave.current = (w) => {
      if (prefersReduced() || !W || !seen || document.hidden) return;
      const power = Math.max(0.2, Math.min(1.4, w.power));
      const speed = 420 + 400 * Math.min(1, power);
      const reach = w.reach ?? Math.hypot(W, H) * (0.22 + 0.5 * Math.min(1, power));
      live.push({ ...w, power, t0: performance.now(), speed, life: (reach / speed) * 1000 });
      if (!raf) raf = requestAnimationFrame(paint);
    };

    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (!seen) halt();
    });
    io.observe(canvas);
    const onVis = () => {
      if (document.hidden) halt();
    };
    document.addEventListener("visibilitychange", onVis);
    document.fonts?.ready.then(build);
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf);
      wave.current = () => {};
    };
  }, [seed, focus, clear]);

  return <canvas ref={canvasRef} className="home-field" aria-hidden="true" />;
}

"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { prefersReduced } from "./fx";

export interface Pulse {
  x: number;
  y: number;
  power: number;
  push?: -1 | 0 | 1;
  gold?: boolean;
}

export interface FieldHandle {
  pulse: (p: Pulse) => void;
  pulseFrom: (el: Element | null, power: number, opts?: Omit<Pulse, "x" | "y" | "power">) => void;
}

const REST = "........:::::/=";
const RAMP = ".:/=<>{}#";

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

type Live = Pulse & { t0: number; life: number; speed: number };
type Cell = { x: number; y: number; v: number; g: number };

export function GlyphField({ seed, className = "field", ref }: { seed: string; className?: string; ref?: Ref<FieldHandle> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulse = useRef<(p: Pulse) => void>(() => {});

  useImperativeHandle(
    ref,
    () => ({
      pulse: (p) => pulse.current(p),
      pulseFrom: (el, power, opts) => {
        const c = canvasRef.current;
        if (!c || !el) return;
        const a = c.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        pulse.current({ x: b.left + b.width / 2 - a.left, y: b.top + b.height / 2 - a.top, power, ...opts });
      },
    }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let W = 0, H = 0, dpr = 1, cell = 14, raf = 0;
    let cells: Cell[] = [];
    let base: HTMLCanvasElement | null = null;
    let live: Live[] = [];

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
          const d = Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2));
          const k = Math.min(1, Math.max(0, (1.02 - d) / 0.55));
          if (k > 0) cells.push({ x, y, v: k * k * (3 - 2 * k), g: rnd() });
        }
      base = document.createElement("canvas");
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext("2d");
      if (b) {
        b.scale(dpr, dpr);
        b.font = `500 ${cell - 3}px "JetBrains Mono", monospace`;
        b.textAlign = "center";
        b.textBaseline = "middle";
        for (const c of cells) {
          b.fillStyle = `rgb(240 238 232 / ${((0.045 + 0.05 * c.g) * c.v).toFixed(3)})`;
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
        ctx.font = `500 ${cell - 3}px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const c of cells) {
          let k = 0, gold = false;
          for (const p of live) {
            const t = now - p.t0;
            const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy);
            const off = d - (p.speed * t) / 1000;
            if (off > 60 || off < -90) continue;
            const band = Math.exp(-(off * off) / (off > 0 ? 220 : 900));
            const lean = p.push ? 1 + 0.7 * p.push * (dx / (d || 1)) : 1;
            const e = p.power * band * (1 - t / p.life) * lean;
            if (e > k) {
              k = e;
              gold = !!p.gold;
            }
          }
          k *= c.v;
          if (k < 0.05) continue;
          const g = Math.min(RAMP.length - 1, Math.floor((k * 0.8 + c.g * 0.2) * RAMP.length));
          ctx.fillStyle = gold ? `rgb(242 193 78 / ${Math.min(0.95, k).toFixed(3)})` : `rgb(239 229 207 / ${Math.min(0.85, k * 0.8).toFixed(3)})`;
          ctx.fillText(RAMP[g], c.x, c.y);
        }
      }
      raf = live.length ? requestAnimationFrame(paint) : 0;
    }

    pulse.current = (p) => {
      if (prefersReduced() || !W) return;
      const power = Math.max(0.2, Math.min(1.4, p.power));
      const reach = Math.hypot(W, H) * (0.22 + 0.5 * Math.min(1, power));
      const speed = 460 + 360 * Math.min(1, power);
      live.push({ ...p, power, t0: performance.now(), speed, life: (reach / speed) * 1000 });
      if (!raf) raf = requestAnimationFrame(paint);
    };

    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    document.fonts?.ready.then(build);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      pulse.current = () => {};
    };
  }, [seed]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}

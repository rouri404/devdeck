"use client";

import { useEffect, useRef } from "react";

const ARROW = "M9.1 5.21L25.6 11.71A3 3 0 0 1 25.69 17.25L20.13 19.66L17.79 25.6A3 3 0 0 1 12.24 25.67L5.24 9.17A3 3 0 0 1 9.1 5.21Z";
const HAND = "M10.5 17.5V6a2.75 2.75 0 0 1 5.5 0v7.2a2.4 2.4 0 0 1 4.6 .4a2.4 2.4 0 0 1 4.6 .8a2.15 2.15 0 0 1 4.3 .6V21c0 5.2-3.6 9-8.8 9h-2.4c-3.2 0-5.2-1.3-7-3.9L6.3 20.6c-1-1.5-.7-3.1 .5-3.9c1.2-.8 2.8-.5 3.7 .8Z";
const SPOT = { arrow: [5, 5], hand: [13, 4] } as const;
const POINTS = 120;
const MORPH_MS = 140;
const CLICKABLE = 'a[href], button, summary, select, label[for], [role="button"], input:is([type="checkbox"], [type="radio"], [type="range"], [type="submit"], [type="button"])';
const NATIVE = 'textarea, input:not([type]), input:is([type="text"], [type="search"], [type="url"], [type="email"]), [aria-busy="true"]';

type Pt = [number, number];

function modeOf(t: EventTarget | null) {
  if (!(t instanceof Element)) return "arrow";
  if (t.closest(NATIVE)) return "native";
  const hit = t.closest(CLICKABLE);
  return hit && !hit.matches(':disabled, [aria-disabled="true"]') ? "hand" : "arrow";
}

// Contorno em pontos, com o ponto de clique na origem, para os dois desenhos se transformarem um no outro.
function sample(d: string, [x, y]: readonly [number, number]): Pt[] {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const len = path.getTotalLength();
  return Array.from({ length: POINTS }, (_, i) => {
    const p = path.getPointAtLength((len * i) / POINTS);
    return [p.x - x, p.y - y];
  });
}

// Gira o início do segundo contorno até os pontos viajarem o mínimo.
function align(from: Pt[], to: Pt[]): Pt[] {
  let best = to;
  let cost = Infinity;
  for (let s = 0; s < POINTS; s++) {
    const turned = [...to.slice(s), ...to.slice(0, s)];
    const c = turned.reduce((sum, p, i) => sum + (p[0] - from[i][0]) ** 2 + (p[1] - from[i][1]) ** 2, 0);
    if (c < cost) {
      cost = c;
      best = turned;
    }
  }
  return best;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// CSS não anima a troca de cursor, então o ponteiro é desenhado na página; cursor.css segue valendo sem ele.
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const sway = el.querySelector<SVGGElement>(".cur-sway")!;
    const shape = el.querySelector<SVGPathElement>(".cur-shape")!;
    const lines = el.querySelector<SVGPathElement>(".cur-lines")!;
    const query = matchMedia("(pointer: fine) and (forced-colors: none) and (prefers-reduced-motion: no-preference)");
    const root = document.documentElement;
    let arrow: Pt[] | null = null;
    let hand: Pt[] = [];
    let morph = 0;
    let goal = 0;
    let frame = 0;
    let before = 0;
    let x = 0;
    let seenX = 0;
    let angle = 0;
    let spin = 0;
    let grow = 1;
    let dir = 0;
    let turns: number[] = [];

    const draw = () => {
      arrow ??= sample(ARROW, SPOT.arrow);
      if (!hand.length) hand = align(arrow, sample(HAND, SPOT.hand));
      const k = ease(morph);
      if (morph === 0 || morph === 1) {
        const [sx, sy] = morph ? SPOT.hand : SPOT.arrow;
        shape.setAttribute("d", morph ? HAND : ARROW);
        shape.setAttribute("transform", `translate(${-sx} ${-sy})`);
      } else {
        shape.setAttribute("d", `M${arrow.map((p, i) => `${(p[0] + (hand[i][0] - p[0]) * k).toFixed(2)} ${(p[1] + (hand[i][1] - p[1]) * k).toFixed(2)}`).join("L")}Z`);
        shape.removeAttribute("transform");
      }
      lines.style.opacity = String(Math.max(0, (k - 0.7) / 0.3));
    };

    const tick = (now: number) => {
      const dt = Math.min(32, now - before) || 16;
      before = now;
      if (morph !== goal) {
        morph = goal > morph ? Math.min(1, morph + dt / MORPH_MS) : Math.max(0, morph - dt / MORPH_MS);
        draw();
      }
      const lean = Math.max(-20, Math.min(20, (x - seenX) * 0.7));
      seenX = x;
      spin = (spin + (lean - angle) * 0.12) * 0.76;
      angle += spin;
      turns = turns.filter((t) => now - t < 600);
      grow += ((turns.length >= 4 ? 1.9 : 1) - grow) * 0.14;
      sway.style.transform = `rotate(${angle.toFixed(2)}deg) scale(${grow.toFixed(3)})`;
      const still = morph === goal && Math.abs(angle) < 0.05 && Math.abs(spin) < 0.05 && Math.abs(grow - 1) < 0.005 && !turns.length;
      frame = still ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const hide = () => {
      el.classList.remove("on", "down");
      root.classList.remove("has-cursor");
    };
    const move = (e: PointerEvent) => {
      if (!query.matches || e.pointerType !== "mouse") return hide();
      if (!el.classList.contains("on")) {
        seenX = x = e.clientX;
        draw();
      }
      const dx = e.clientX - x;
      if (Math.abs(dx) > 6 && Math.sign(dx) !== dir) {
        if (dir) turns.push(performance.now());
        dir = Math.sign(dx);
      }
      x = e.clientX;
      el.style.translate = `${e.clientX}px ${e.clientY}px`;
      const mode = modeOf(e.target);
      el.dataset.mode = mode;
      if (mode !== "native") goal = mode === "hand" ? 1 : 0;
      el.classList.add("on");
      root.classList.add("has-cursor");
      wake();
    };
    const down = (e: PointerEvent) => {
      move(e);
      el.classList.add("down");
    };
    const up = () => el.classList.remove("down");
    addEventListener("pointermove", move, true);
    addEventListener("pointerover", move, true);
    addEventListener("pointerdown", down, true);
    addEventListener("pointerup", up, true);
    addEventListener("blur", up);
    root.addEventListener("pointerleave", hide);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move, true);
      removeEventListener("pointerover", move, true);
      removeEventListener("pointerdown", down, true);
      removeEventListener("pointerup", up, true);
      removeEventListener("blur", up);
      root.removeEventListener("pointerleave", hide);
      hide();
    };
  }, []);

  return (
    <div ref={ref} className="cur" aria-hidden="true" data-mode="arrow">
      <svg width="1" height="1">
        <g className="cur-sway">
          <path className="cur-shape" />
          <path className="cur-lines" d="M3 9v5M7.6 9.8V14M12.2 11v3.5" />
        </g>
      </svg>
    </div>
  );
}

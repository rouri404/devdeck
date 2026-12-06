import { STAT_ORDER, type StatKey } from "@/lib/types";
import { COUNTERS } from "@/lib/rules/duel";
import { STAT_INFO } from "@/lib/card/view";

const RING: StatKey[] = ["poder", "carisma", "sinergia", "versatilidade", "constancia", "velocidade"];

export function CounterRing({ highlight }: { highlight?: StatKey[] }) {
  const R = 118, cx = 190, cy = 160;
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / RING.length;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as const;
  };
  const on = (s: StatKey) => !highlight || highlight.includes(s);
  const w = (s: StatKey) => STAT_INFO[s].label.length * 6.6 + 20;
  return (
    <svg className="ring" viewBox="0 0 380 320" role="img" aria-labelledby="ring-t">
      <title id="ring-t">
        {STAT_ORDER.map((s) => `${STAT_INFO[s].label} contra-ataca ${STAT_INFO[COUNTERS[s]].label}`).join(", ")}
      </title>
      <defs>
        <marker id="ring-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1 9 5 0 9z" fill="currentColor" />
        </marker>
      </defs>
      {RING.map((s, i) => {
        const [x1, y1] = pos(i);
        const [x2, y2] = pos((i + 1) % RING.length);
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), k = 40 / len;
        const mx = (x1 + x2) / 2 + (dy / len) * 14, my = (y1 + y2) / 2 - (dx / len) * 14;
        return (
          <path
            key={s}
            className={on(s) ? "ring-arrow" : "ring-arrow dim"}
            d={`M${x1 + dx * k} ${y1 + dy * k} Q${mx} ${my} ${x2 - dx * k} ${y2 - dy * k}`}
            markerEnd="url(#ring-head)"
          />
        );
      })}
      {RING.map((s, i) => {
        const [x, y] = pos(i);
        return (
          <g key={s} className={on(s) ? "ring-node" : "ring-node dim"} transform={`translate(${x} ${y})`}>
            <rect x={-w(s) / 2} y="-13" width={w(s)} height="26" rx="13" />
            <text y="4">{STAT_INFO[s].label}</text>
          </g>
        );
      })}
      <text className="ring-center" x={cx} y={cy - 6}>
        ×1,2
      </text>
      <text className="ring-center-sub" x={cx} y={cy + 14}>
        para quem contra-ataca
      </text>
    </svg>
  );
}

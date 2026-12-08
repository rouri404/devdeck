import type { Element } from "@/lib/rules/match";
import { EL_VERB, ElIcon } from "./LiveCardView";

const ORDER: Element[] = ["teste", "bug", "deploy"];

export function ElementRing({ hl = null }: { hl?: Element | null }) {
  const cx = 180, cy = 150, R = 100;
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as const;
  };
  return (
    <svg className={hl ? "live-ring has-hl" : "live-ring"} viewBox="0 0 360 300" role="img" aria-labelledby="live-ring-t">
      <title id="live-ring-t">Teste pega bug, bug derruba deploy, deploy atropela teste</title>
      <defs>
        <marker id="live-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1 9 5 0 9z" fill="var(--text-3)" />
        </marker>
      </defs>
      {ORDER.map((e, i) => {
        const [x1, y1] = pos(i);
        const [x2, y2] = pos((i + 1) % 3);
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), k = 44 / len;
        const mx = (x1 + x2) / 2 + (dy / len) * 26, my = (y1 + y2) / 2 - (dx / len) * 26;
        return (
          <g key={e} className={hl === e ? "hl" : undefined}>
            <path className="arc" d={`M${x1 + dx * k} ${y1 + dy * k} Q${mx} ${my} ${x2 - dx * k} ${y2 - dy * k}`} markerEnd="url(#live-head)" />
            <text className="verb" x={(x1 + x2) / 2 + (dy / len) * 44} y={(y1 + y2) / 2 - (dx / len) * 44 + 4}>
              {EL_VERB[e]}
            </text>
          </g>
        );
      })}
      {ORDER.map((e, i) => {
        const [x, y] = pos(i);
        return (
          <g key={e} data-el={e} className={hl === e || (hl && ORDER[(ORDER.indexOf(hl) + 1) % 3] === e) ? "hl" : undefined}>
            <circle className="node" cx={x} cy={y} r={30} />
            <svg x={x - 12} y={y - 18} width={24} height={24} className="ring-i">
              <ElIcon el={e} className="ring-i-in" />
            </svg>
            <text x={x} y={y + 18}>
              {e}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

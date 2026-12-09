import type { CSSProperties } from "react";
import "@/styles/pop.css";

const GLYPHS = ["{", "}", "<", ">", "/", "=", ":", "#"];

// Ângulo, alcance, giro e atraso variam por faísca para o estouro não sair em roda perfeita.
function spark(id: number, i: number, n: number, small: boolean) {
  const k = (id * 31 + i * 53) % 97;
  const a = ((i + (k % 40) / 100) / n) * Math.PI * 2 + id;
  const d = (small ? 22 : 38) + (k % (small ? 12 : 28));
  return {
    "--x": `${Math.round(Math.cos(a) * d)}px`,
    "--y": `${Math.round(Math.sin(a) * d)}px`,
    "--spin": `${(k % 2 ? 1 : -1) * (40 + k)}deg`,
    "--size": `${0.75 + (k % 6) / 12}`,
    animationDelay: `${k % 45}ms`,
  } as CSSProperties;
}

export const POP_MS = 900;

export function ClickPop({ id, x, y, small = false }: { id: number; x: number; y: number; small?: boolean }) {
  return (
    <div className={`fx-pop ${small ? "is-crowd" : "is-player"}`} style={{ left: x, top: y }}>
      <i />
      {GLYPHS.slice(0, small ? 5 : 8).map((g, i, all) => (
        <span key={g} style={spark(id, i, all.length, small)}>
          {g}
        </span>
      ))}
    </div>
  );
}

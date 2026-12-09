import type { CSSProperties } from "react";

export type TileState = "idle" | "checking" | "found" | "nope" | "copied" | "leaving";

export function CodeTiles({ chars, state = "idle", next, deal }: { chars: string; state?: TileState; next?: number; deal?: boolean }) {
  return (
    <span className={`ct ct-${state}${deal ? " ct-deal" : ""}`} aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className={`ct-slot${i === 3 ? " ct-gap" : ""}${i === next ? " ct-next" : ""}`} style={{ "--i": i } as CSSProperties}>
          {chars[i] && (
            <span className="ct-tile" key={chars[i] + i}>
              {chars[i]}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

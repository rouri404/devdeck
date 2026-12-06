import Link from "next/link";
import type { YearRow } from "@/lib/me/dashboard";

const n = (v: number) => v.toLocaleString("pt-BR");

export function YearBars({ rows, year, metric, unit, hrefFor }: { rows: YearRow[]; year: number; metric: "total" | "xp"; unit: string; hrefFor: (y: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r[metric] ?? 0));
  return (
    <ol className="ybars" style={{ "--cols": rows.length } as React.CSSProperties}>
      {rows.map((r) => {
        const v = r[metric];
        return (
          <li key={r.year} className={r.year === year ? "on" : undefined}>
            <Link href={hrefFor(r.year)} scroll={false} aria-current={r.year === year ? "true" : undefined} aria-label={v === null ? `${r.year}: sem dados` : `${r.year}: ${n(v)} ${unit}`}>
              <span className="yv tnum">{v === null ? "sem dados" : n(v)}</span>
              <span className={`yb${v === null ? " none" : ""}`} style={{ "--h": `${v === null ? 100 : Math.max(2, (v / max) * 100)}%` } as React.CSSProperties} />
              <span className="yl tnum">
                <span className="yl-long">{r.year}</span>
                <span className="yl-short" aria-hidden="true">’{String(r.year).slice(2)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function YearPicker({ years, year, hrefFor }: { years: number[]; year: number; hrefFor: (y: number) => string }) {
  return (
    <details className="bar-pop">
      <summary className="date-btn" aria-label={`Ano: ${year}`}>
        <svg className="i" aria-hidden="true">
          <use href="#i-calendar" />
        </svg>
        <span className="tnum">{year}</span>
        <svg className="i" aria-hidden="true">
          <use href="#i-chevron" />
        </svg>
      </summary>
      <div className="pop pop-years">
        {[...years].reverse().map((y) => (
          <Link key={y} href={hrefFor(y)} scroll={false} aria-current={y === year ? "true" : undefined}>
            {y}
          </Link>
        ))}
      </div>
    </details>
  );
}

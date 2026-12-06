const f = (n: number) => (Math.round(n * 10) / 10).toString();

const RADAR_LABELS = ["poder", "constância", "velocidade", "sinergia", "versatilidade", "carisma"];

export function radarSvg(values: number[]): string {
  const cx = 110, cy = 76, R = 54;
  const pt = (i: number, k: number) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return [cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k];
  };
  const ring = (k: number) => Array.from({ length: 6 }, (_, i) => pt(i, k).map(f).join(",")).join(" ");
  const v = Array.from({ length: 6 }, (_, i) => {
    const n = Number(values[i]);
    return Math.max(0, Math.min(99, Number.isFinite(n) ? n : 0));
  });
  const value = v.map((n, i) => pt(i, Math.max(0.04, n / 99)).map(f).join(",")).join(" ");
  const labels = RADAR_LABELS.map((l, i) => {
    const [x, y] = pt(i, 1.24);
    const anchor = Math.abs(x - cx) < 4 ? "middle" : x > cx ? "start" : "end";
    return `<text x="${f(x)}" y="${f(y + 3)}" text-anchor="${anchor}">${l} <tspan>${v[i]}</tspan></text>`;
  }).join("");
  return `<svg class="radar" viewBox="0 0 220 150" role="img" aria-label="Stats: ${RADAR_LABELS.map((l, i) => `${l} ${v[i]}`).join(", ")}">`
    + `<g class="grid">${[1 / 3, 2 / 3, 1].map((k) => `<polygon points="${ring(k)}"/>`).join("")}</g>`
    + `<polygon data-part="value" points="${value}"/>`
    + `<g class="labels">${labels}</g></svg>`;
}

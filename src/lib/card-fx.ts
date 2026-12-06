const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function cardFxMove(el: HTMLElement, clientX: number, clientY: number, tilt = 1) {
  const r = el.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  const y = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
  const s = el.style;
  el.classList.add("fx-on");
  s.setProperty("--px", x.toFixed(3));
  s.setProperty("--py", y.toFixed(3));
  s.setProperty("--hx", `${(x * 100).toFixed(1)}%`);
  s.setProperty("--hy", `${(y * 100).toFixed(1)}%`);
  s.setProperty("--dist", Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 2).toFixed(3));
  if (reduced()) return;
  s.setProperty("--ry", `${((x - 0.5) * 16 * tilt).toFixed(2)}deg`);
  s.setProperty("--rx", `${((0.5 - y) * 12 * tilt).toFixed(2)}deg`);
  s.setProperty("--sx", `${((0.5 - x) * 24).toFixed(1)}px`);
  s.setProperty("--sy", `${(16 + (0.5 - y) * 16).toFixed(1)}px`);
}

export function cardFxLeave(el: HTMLElement) {
  el.classList.remove("fx-on");
  for (const p of ["--rx", "--ry", "--sx", "--sy"]) el.style.removeProperty(p);
}

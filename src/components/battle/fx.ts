"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

export const prefersReduced = () => typeof matchMedia !== "undefined" && matchMedia(QUERY).matches;

export function useReduced() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(QUERY);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(QUERY).matches,
    () => false,
  );
}

export function useTyped(text: string, cps = 110) {
  const [state, setState] = useState({ text, n: text.length });
  if (state.text !== text) setState({ text, n: prefersReduced() ? text.length : 0 });
  useEffect(() => {
    if (state.n >= text.length) return;
    const t = setTimeout(() => setState((s) => ({ ...s, n: Math.min(s.text.length, s.n + 3) })), 3000 / cps);
    return () => clearTimeout(t);
  }, [state, text, cps]);
  return { shown: text.slice(0, state.n), done: state.n >= text.length, finish: () => setState({ text, n: text.length }) };
}

export function useCount(from: number, to: number, run: boolean, ms = 520) {
  const [v, setV] = useState(from);
  useEffect(() => {
    if (!run || prefersReduced()) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, run, ms]);
  return run && !prefersReduced() ? v : to;
}

import { prefersReduced } from "@/components/battle/fx";

export const MORPH_MS = 560;
const TTL = 10_000;

export interface Arrival {
  login: string;
  at: number;
  t0: number | null;
  landed: boolean;
  shown: boolean;
  wait?: Promise<void>;
}

let current: Arrival | null = null;

// A carta da home só "viaja" quando o navegador anima a troca; sem isso a página da carta faz a entrada de sempre.
export function handOff(login: string) {
  const can = typeof document !== "undefined" && "startViewTransition" in document && !prefersReduced();
  current = can ? { login, at: Date.now(), t0: null, landed: false, shown: false } : null;
}

export function arriving(login?: string) {
  if (!current || Date.now() - current.at > TTL || (login && current.login !== login)) return null;
  return current;
}

export function landIn(a: Arrival) {
  a.t0 ??= performance.now();
  return Math.max(0, a.t0 + MORPH_MS - performance.now());
}

// Trocar o lugar da carta no meio da viagem aborta a View Transition; o conteúdo espera ela pousar.
export function untilArrived(login: string) {
  const a = arriving(login);
  if (!a?.shown || a.t0 === null) return null;
  const left = a.t0 + MORPH_MS - performance.now();
  if (left <= 0) return null;
  return (a.wait ??= new Promise((r) => setTimeout(r, left)));
}

export function arrived() {
  current = null;
}

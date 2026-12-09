import { prefersReduced } from "@/components/battle/fx";
import { sound } from "@/lib/sfx";

export const SIT_MS = 520;
const TTL = 10_000;

export interface Sitting {
  mode: "desafio" | "treino";
  me?: string;
  them?: string;
  landed: boolean;
  t0?: number;
  wait?: Promise<void>;
}

let current: Sitting | null = null;
let expiry: ReturnType<typeof setTimeout> | undefined;
let shownAt = 0;

export function sitDown(s: Omit<Sitting, "landed">) {
  clearTimeout(expiry);
  current = { ...s, landed: false };
  expiry = setTimeout(stood, TTL);
}

export const sitting = () => current;

export function stood() {
  current = null;
}

// O som de sentar acompanha o fim da viagem do botão até o lugar; fica fora do React para não sumir se a mesa trocar de tela antes.
export function seated(s: Sitting) {
  if (s.landed) return;
  s.landed = true;
  const travels = "startViewTransition" in document && !prefersReduced();
  if (travels) s.t0 = performance.now();
  setTimeout(() => sound.play("land"), travels ? SIT_MS : 0);
}

// Trocar o lugar no meio da viagem aborta a View Transition; a mesa de verdade espera o lugar pousar.
export function untilSeated() {
  const s = current;
  if (!s?.t0) return null;
  const left = s.t0 + SIT_MS - performance.now();
  if (left <= 0) return null;
  // O timer pode disparar antes do relógio completar; quem encerra a espera é ele, não a conta acima.
  return (s.wait ??= new Promise((r) =>
    setTimeout(() => {
      s.t0 = undefined;
      r();
    }, left),
  ));
}

export function markShown() {
  shownAt = performance.now();
}

export const shownRecently = () => shownAt > 0 && performance.now() - shownAt < 4000;

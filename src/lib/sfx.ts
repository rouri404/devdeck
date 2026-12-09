type Wave = OscillatorType | "noise";
type Filter = { type: BiquadFilterType; f: [number, number]; q?: number };

interface Voice {
  wave: Wave;
  f: [number, number];
  at?: number;
  d: number;
  g: number;
  filter?: Filter;
}

const lp = (a: number, b: number): Filter => ({ type: "lowpass", f: [a, b] });
const bp = (a: number, b: number, q = 1): Filter => ({ type: "bandpass", f: [a, b], q });
const hp = (a: number): Filter => ({ type: "highpass", f: [a, a] });
const note = (f: number, at: number, d: number, g = 0.3, wave: Wave = "triangle"): Voice => ({ wave, f: [f, f], at, d, g });

const SOUNDS = {
  deal: [{ wave: "noise", f: [0, 0], d: 0.16, g: 0.22, filter: bp(1600, 3400, 0.8) }],
  land: [
    { wave: "noise", f: [0, 0], d: 0.08, g: 0.4, filter: lp(900, 280) },
    { wave: "sine", f: [150, 70], d: 0.12, g: 0.4 },
  ],
  flip: [
    { wave: "noise", f: [0, 0], d: 0.06, g: 0.26, filter: bp(2600, 1300, 1.2) },
    { wave: "noise", f: [0, 0], at: 0.06, d: 0.05, g: 0.2, filter: bp(3200, 1800, 1.2) },
  ],
  play: [
    { wave: "noise", f: [0, 0], d: 0.07, g: 0.45, filter: lp(2400, 700) },
    { wave: "sine", f: [180, 90], d: 0.09, g: 0.3 },
  ],
  drop: [
    { wave: "noise", f: [0, 0], d: 0.06, g: 0.2, filter: lp(1800, 600) },
    { wave: "sine", f: [160, 90], d: 0.08, g: 0.14 },
  ],
  reveal: [
    { wave: "noise", f: [0, 0], d: 0.08, g: 0.26, filter: bp(2600, 1200, 1.1) },
    { wave: "noise", f: [0, 0], at: 0.035, d: 0.08, g: 0.24, filter: bp(3000, 1500, 1.1) },
  ],
  take: [{ wave: "noise", f: [0, 0], d: 0.2, g: 0.14, filter: bp(1100, 2800, 0.9) }],
  win: [note(660, 0, 0.12), note(990, 0.09, 0.24)],
  lose: [{ wave: "triangle", f: [440, 420], d: 0.12, g: 0.24 }, { wave: "triangle", f: [330, 300], at: 0.1, d: 0.26, g: 0.24 }],
  tie: [note(550, 0, 0.1, 0.22), note(550, 0.12, 0.14, 0.18)],
  count: [note(740, 0, 0.08, 0.26, "sine")],
  go: [note(1110, 0, 0.18, 0.28, "sine"), note(555, 0, 0.18, 0.14)],
  tick: [
    note(1500, 0, 0.03, 0.12, "sine"),
    { wave: "noise", f: [0, 0], d: 0.015, g: 0.06, filter: hp(3000) },
  ],
  victory: [note(523, 0, 0.14), note(659, 0.09, 0.14), note(784, 0.18, 0.14), note(1047, 0.27, 0.5, 0.26)],
  defeat: [note(392, 0, 0.16, 0.24), note(330, 0.14, 0.16, 0.22), note(262, 0.28, 0.5, 0.2)],
  draw: [note(494, 0, 0.16, 0.22), note(440, 0.15, 0.4, 0.2)],
  clash: [
    { wave: "noise", f: [0, 0], d: 0.1, g: 0.38, filter: lp(1300, 300) },
    { wave: "sine", f: [120, 60], d: 0.14, g: 0.38 },
  ],
  stamp: [
    { wave: "sine", f: [95, 48], d: 0.24, g: 0.5 },
    { wave: "noise", f: [0, 0], d: 0.12, g: 0.4, filter: lp(700, 200) },
    note(196, 0.03, 0.32, 0.1),
  ],
  nope: [{ wave: "triangle", f: [220, 190], d: 0.09, g: 0.18 }, { wave: "triangle", f: [200, 170], at: 0.1, d: 0.12, g: 0.16 }],
  on: [note(880, 0, 0.07, 0.18, "sine")],
  pop: [{ wave: "sine", f: [420, 820], d: 0.08, g: 0.2 }, { wave: "sine", f: [1250, 1500], at: 0.03, d: 0.05, g: 0.06 }],
  tap: [
    { wave: "sine", f: [1250, 900], d: 0.035, g: 0.1 },
    { wave: "noise", f: [0, 0], d: 0.012, g: 0.05, filter: hp(2500) },
  ],
} satisfies Record<string, Voice[]>;

export type SoundName = keyof typeof SOUNDS;

const KEY = "devdeck:som";
const MASTER = 0.22;
const SAME_MS = 60;
const MEMORY = 256;

type Store = Pick<Storage, "getItem" | "setItem">;
type AudioCtor = new () => AudioContext;

export interface SoundEnv {
  storage?: () => Store | null | undefined;
  audio?: () => AudioCtor | null | undefined;
  active?: () => boolean;
  now?: () => number;
}

export function createSound(env: SoundEnv = {}) {
  const now = env.now ?? (() => Date.now());
  const listeners = new Set<() => void>();
  const keys = new Set<string>();
  const last = new Map<SoundName, number>();
  let ctx: AudioContext | null = null;
  let broken = false;
  let noise: AudioBuffer | null = null;
  let cached: boolean | null = null;

  const store = () => {
    try {
      return env.storage?.() ?? null;
    } catch {
      return null;
    }
  };

  function enabled() {
    if (cached === null) {
      try {
        cached = store()?.getItem(KEY) !== "off";
      } catch {
        cached = true;
      }
    }
    return cached;
  }

  function setEnabled(on: boolean) {
    cached = on;
    try {
      store()?.setItem(KEY, on ? "on" : "off");
    } catch {}
    listeners.forEach((l) => l());
    if (on) play("on");
  }

  function subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  }

  function context() {
    if (ctx || broken) return ctx;
    try {
      const Ctor = env.audio?.();
      if (!Ctor) {
        broken = true;
        return null;
      }
      ctx = new Ctor();
    } catch {
      broken = true;
    }
    return ctx;
  }

  function noiseOf(c: AudioContext) {
    if (noise) return noise;
    const n = Math.floor(c.sampleRate * 0.5);
    noise = c.createBuffer(1, n, c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    return noise;
  }

  function voice(c: AudioContext, out: AudioNode, v: Voice, t0: number) {
    const t = t0 + (v.at ?? 0);
    const end = t + v.d;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(v.g, t + Math.min(0.012, v.d / 4));
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    env.connect(out);
    let into: AudioNode = env;
    if (v.filter) {
      const f = c.createBiquadFilter();
      f.type = v.filter.type;
      f.Q.value = v.filter.q ?? 0.7;
      f.frequency.setValueAtTime(v.filter.f[0], t);
      f.frequency.exponentialRampToValueAtTime(v.filter.f[1], end);
      f.connect(env);
      into = f;
    }
    let src: AudioScheduledSourceNode;
    if (v.wave === "noise") {
      const b = c.createBufferSource();
      b.buffer = noiseOf(c);
      src = b;
    } else {
      const o = c.createOscillator();
      o.type = v.wave;
      o.frequency.setValueAtTime(v.f[0], t);
      if (v.f[1] !== v.f[0]) o.frequency.exponentialRampToValueAtTime(v.f[1], end);
      src = o;
    }
    src.connect(into);
    src.start(t);
    src.stop(end + 0.02);
  }

  function play(name: SoundName, key?: string) {
    if (!enabled() || !(env.active?.() ?? false)) return false;
    if (key !== undefined) {
      if (keys.has(key)) return false;
      keys.add(key);
      if (keys.size > MEMORY) keys.delete(keys.values().next().value as string);
    }
    const t = now();
    if (t - (last.get(name) ?? -Infinity) < SAME_MS) return false;
    last.set(name, t);
    const c = context();
    if (!c) return false;
    try {
      if (c.state === "suspended") void c.resume().catch(() => {});
      const out = c.createGain();
      out.gain.value = MASTER;
      out.connect(c.destination);
      const t0 = c.currentTime + 0.01;
      for (const v of SOUNDS[name] as Voice[]) voice(c, out, v, t0);
      return true;
    } catch {
      return false;
    }
  }

  function warm() {
    if (!enabled()) return;
    const c = context();
    if (c?.state === "suspended") void c.resume().catch(() => {});
  }

  return { play, enabled, setEnabled, subscribe, warm };
}

export type Sound = ReturnType<typeof createSound>;

let touched = false;

const browser = typeof window !== "undefined";

export const sound: Sound = createSound(
  browser
    ? {
        storage: () => window.localStorage,
        audio: () => window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext,
        active: () => touched,
      }
    : {},
);

if (browser) {
  const arm = () => {
    touched = true;
    sound.warm();
    window.removeEventListener("pointerdown", arm, true);
    window.removeEventListener("keydown", arm, true);
  };
  window.addEventListener("pointerdown", arm, true);
  window.addEventListener("keydown", arm, true);
}

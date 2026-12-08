import { describe, expect, test } from "vitest";
import { createSound } from "@/lib/sfx";

function memory(init: Record<string, string> = {}) {
  const data = new Map(Object.entries(init));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data };
}

function fakeAudio() {
  const log = { created: 0, started: 0, resumed: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {} });
  class Ctx {
    state = "suspended";
    currentTime = 0;
    sampleRate = 8000;
    destination = node();
    constructor() {
      log.created++;
    }
    resume() {
      log.resumed++;
      return Promise.resolve();
    }
    createGain() {
      return { ...node(), gain: param() };
    }
    createBiquadFilter() {
      return { ...node(), type: "lowpass", Q: param(), frequency: param() };
    }
    createOscillator() {
      return { ...node(), type: "sine", frequency: param(), start: () => log.started++, stop() {} };
    }
    createBufferSource() {
      return { ...node(), buffer: null, start: () => log.started++, stop() {} };
    }
    createBuffer(_c: number, n: number) {
      return { getChannelData: () => new Float32Array(n) };
    }
  }
  return { Ctor: Ctx as unknown as new () => AudioContext, log };
}

describe("som", () => {
  test("liga por padrão e lembra quando desliga", () => {
    const storage = memory();
    const a = createSound({ storage: () => storage });
    expect(a.enabled()).toBe(true);
    a.setEnabled(false);
    expect(storage.data.get("devdeck:som")).toBe("off");
    expect(createSound({ storage: () => storage }).enabled()).toBe(false);
    a.setEnabled(true);
    expect(createSound({ storage: () => storage }).enabled()).toBe(true);
  });

  test("avisa quem assina quando o estado muda", () => {
    const s = createSound({ storage: () => memory() });
    let calls = 0;
    const off = s.subscribe(() => calls++);
    s.setEnabled(false);
    off();
    s.setEnabled(true);
    expect(calls).toBe(1);
  });

  test("sem localStorage continua ligado e não quebra", () => {
    const s = createSound({
      storage: () => {
        throw new Error("bloqueado");
      },
    });
    expect(s.enabled()).toBe(true);
    expect(() => s.setEnabled(false)).not.toThrow();
    expect(s.enabled()).toBe(false);
  });

  test("não toca nada antes da primeira interação", () => {
    const { Ctor, log } = fakeAudio();
    let active = false;
    const s = createSound({ storage: () => memory(), audio: () => Ctor, active: () => active });
    expect(s.play("flip")).toBe(false);
    expect(log.created).toBe(0);
    active = true;
    expect(s.play("flip")).toBe(true);
    expect(log.created).toBe(1);
    expect(log.started).toBeGreaterThan(0);
  });

  test("desligado não toca nem cria o contexto de áudio", () => {
    const { Ctor, log } = fakeAudio();
    const s = createSound({ storage: () => memory({ "devdeck:som": "off" }), audio: () => Ctor, active: () => true });
    expect(s.play("land")).toBe(false);
    expect(log.created).toBe(0);
  });

  test("sem AudioContext vira no-op", () => {
    const missing = createSound({ storage: () => memory(), audio: () => undefined, active: () => true });
    expect(missing.play("land")).toBe(false);
    const throwing = createSound({
      storage: () => memory(),
      audio: () =>
        class {
          constructor() {
            throw new Error("sem áudio");
          }
        } as unknown as new () => AudioContext,
      active: () => true,
    });
    expect(() => throwing.play("land")).not.toThrow();
    expect(throwing.play("land")).toBe(false);
    expect(() => createSound().play("land")).not.toThrow();
  });

  test("a mesma chave toca uma vez só", () => {
    const { Ctor } = fakeAudio();
    let t = 0;
    const s = createSound({ storage: () => memory(), audio: () => Ctor, active: () => true, now: () => (t += 1000) });
    expect(s.play("reveal", "m1:r3")).toBe(true);
    expect(s.play("reveal", "m1:r3")).toBe(false);
    expect(s.play("reveal", "m1:r4")).toBe(true);
  });

  test("o mesmo som em sequência rápida toca uma vez", () => {
    const { Ctor } = fakeAudio();
    let t = 0;
    const s = createSound({ storage: () => memory(), audio: () => Ctor, active: () => true, now: () => t });
    expect(s.play("tick")).toBe(true);
    t += 10;
    expect(s.play("tick")).toBe(false);
    t += 1000;
    expect(s.play("tick")).toBe(true);
  });
});

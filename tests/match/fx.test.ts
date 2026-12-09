import { describe, expect, test } from "vitest";
import { EMOJIS, createGate, parseFx, pointIn, spotOf, type Zone } from "@/lib/match/fx";

const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });
const zones: [Zone, ReturnType<typeof rect>][] = [
  ["table", rect(0, 0, 1000, 800)],
  ["seat-b", rect(100, 0, 800, 100)],
  ["seat-a", rect(100, 700, 800, 100)],
];

describe("posição por zona", () => {
  test("a menor zona sob o ponto vence", () => {
    expect(spotOf(zones, 500, 750, "a")).toEqual({ z: "seat-a", x: 0.5, y: 0.5 });
  });
  test("na mesa, a altura é medida a partir de quem está embaixo", () => {
    expect(spotOf(zones, 250, 200, "a")).toEqual({ z: "table", x: 0.25, y: 0.25 });
    expect(spotOf(zones, 250, 200, "b")).toEqual({ z: "table", x: 0.25, y: 0.75 });
    expect(pointIn(rect(0, 0, 1000, 800), { z: "table", x: 0.25, y: 0.75 }, "b")).toEqual({ x: 250, y: 200 });
  });
  test("fora da mesa não há posição", () => {
    expect(spotOf(zones, 1200, 10, "a")).toBeNull();
  });
});

describe("o que chega de fora", () => {
  const ok = { k: "emoji", z: "center", x: 0.5, y: 0.5, e: EMOJIS[0] };
  test("aceita só o formato esperado", () => {
    expect(parseFx(ok)).toEqual(ok);
    expect(parseFx(JSON.stringify(ok))).toEqual(ok);
    expect(parseFx({ ...ok, k: "move", e: undefined })).toEqual({ k: "move", z: "center", x: 0.5, y: 0.5 });
    for (const bad of [null, "x", { ...ok, e: "<img>" }, { ...ok, z: "body" }, { ...ok, x: 2 }, { ...ok, y: "1" }, { ...ok, k: "script" }]) expect(parseFx(bad)).toBeNull();
  });
});

describe("limites", () => {
  test("clique a cada 400 ms; emoji a cada 1,5 s no jogador e 3 s na plateia", () => {
    let t = 0;
    const pass = createGate(() => t);
    expect(pass("ana", "click", true)).toBe(true);
    t = 399;
    expect(pass("ana", "click", true)).toBe(false);
    t = 400;
    expect(pass("ana", "click", true)).toBe(true);
    expect(pass("ana", "emoji", true)).toBe(true);
    expect(pass("zed", "emoji", false)).toBe(true);
    t = 1900;
    expect(pass("ana", "emoji", true)).toBe(true);
    expect(pass("zed", "emoji", false)).toBe(false);
    t = 3400;
    expect(pass("zed", "emoji", false)).toBe(true);
  });
});

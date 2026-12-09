import { afterEach, expect, test, vi } from "vitest";
import { sitDown, sitting, stood, untilSeated } from "@/components/match/sitting";

afterEach(() => {
  stood();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("a espera termina mesmo se o timer disparar um pouco antes do relógio", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  sitDown({ mode: "desafio" });
  sitting()!.t0 = now;
  const wait = untilSeated();
  expect(wait).not.toBeNull();
  now += 519.6;
  await vi.advanceTimersByTimeAsync(520);
  await wait;
  expect(untilSeated()).toBeNull();
});

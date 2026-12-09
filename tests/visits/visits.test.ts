import { expect, test } from "vitest";
import { memoryKv } from "@/lib/store/kv";
import { countVisit } from "@/lib/visits/count";

const NOW = new Date("2026-12-09T23:30:00Z");
const browser = new Headers({ "sec-fetch-site": "same-origin", "user-agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/140" });

test("soma no total e no dia", async () => {
  const kv = memoryKv();
  expect(await countVisit(kv, browser, NOW)).toBe(true);
  await countVisit(kv, browser, NOW);
  expect(await kv.hgetall("visits")).toEqual({ total: "2", "2026-12-09": "2" });
});

test("não conta robô nem chamada de fora do site", async () => {
  const kv = memoryKv();
  expect(await countVisit(kv, new Headers({ "sec-fetch-site": "same-origin", "user-agent": "Googlebot/2.1" }), NOW)).toBe(false);
  expect(await countVisit(kv, new Headers({ "sec-fetch-site": "cross-site", "user-agent": "Mozilla/5.0" }), NOW)).toBe(false);
  expect(await countVisit(kv, new Headers({ "user-agent": "curl/8" }), NOW)).toBe(false);
  expect(await kv.hgetall("visits")).toEqual({});
});

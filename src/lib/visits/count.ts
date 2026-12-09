import type { Kv } from "@/lib/store/kv";

const ROBOT = /bot|crawl|spider|preview|headless|lighthouse/i;

export async function countVisit(kv: Kv, headers: Headers, now: Date): Promise<boolean> {
  if (headers.get("sec-fetch-site") !== "same-origin" || ROBOT.test(headers.get("user-agent") ?? "")) return false;
  await Promise.all([kv.hincrby("visits", "total", 1), kv.hincrby("visits", now.toISOString().slice(0, 10), 1)]);
  return true;
}

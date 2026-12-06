import { db } from "@/lib/store/db";
import { kv } from "@/lib/store/kv";
import { memoryDuelRepo, pgDuelRepo, type DuelRepo } from "@/lib/duel/repo";
import type { DuelDeps } from "@/lib/duel/service";

let memory: DuelRepo | null = null;

export function duelDeps(): DuelDeps {
  const pool = db();
  return { repo: pool ? pgDuelRepo(pool) : (memory ??= memoryDuelRepo()), kv: kv() };
}

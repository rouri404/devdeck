import { db } from "@/lib/store/db";
import { kv } from "@/lib/store/kv";
import { memoryMatchRepo, pgMatchRepo, type MatchRepo } from "./repo";
import { ablyNotifier } from "./ably";
import { silentNotifier, type MatchDeps, type Notifier } from "./service";

let memory: MatchRepo | null = null;

export function matchRepo(): MatchRepo {
  const pool = db();
  return pool ? pgMatchRepo(pool) : (memory ??= memoryMatchRepo());
}

const KEY_RE = /^[^.:\s]+\.[^.:\s]+:\S+$/;

export function ablyKey(): string | null {
  const key = process.env.ABLY_API_KEY?.trim();
  return key && KEY_RE.test(key) ? key : null;
}

export function notifier(): Notifier {
  const key = ablyKey();
  return key ? ablyNotifier(key) : silentNotifier;
}

export function matchDeps(): MatchDeps {
  return { kv: kv(), repo: matchRepo(), notifier: notifier(), now: Date.now };
}

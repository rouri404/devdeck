import { describe, expect, test, vi } from "vitest";
import { memoryKv, type Kv } from "@/lib/store/kv";
import { sharedHistory, sharedSnapshot } from "@/lib/card/shared-cache";
import type { SnapshotResult } from "@/lib/card/service";
import type { GithubSnapshot, HistorySnapshot } from "@/lib/types";

const H = 3600_000;
const snap = (fetchedAt: string) => ({ login: "ana", fetchedAt } as unknown as GithubSnapshot);

function setup(start = Date.parse("2026-12-06T12:00:00Z")) {
  let t = start;
  const store: Kv = memoryKv(() => t);
  return { store, now: () => new Date(t), advance: (ms: number) => (t += ms) };
}

describe("sharedSnapshot", () => {
  test("busca uma vez e serve do Redis enquanto estiver fresco", async () => {
    const { store, now, advance } = setup();
    const fetch = vi.fn(async (): Promise<SnapshotResult> => ({ ok: true, snapshot: snap(now().toISOString()) }));
    await sharedSnapshot(store, "Ana", now(), fetch);
    advance(5 * H);
    const r = await sharedSnapshot(store, "ana", now(), fetch);
    expect(r.ok).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("depois de 6 horas busca de novo, e se o GitHub falhar serve o velho", async () => {
    const { store, now, advance } = setup();
    const ok = vi.fn(async (): Promise<SnapshotResult> => ({ ok: true, snapshot: snap(now().toISOString()) }));
    await sharedSnapshot(store, "ana", now(), ok);
    advance(7 * H);
    const fail = vi.fn(async (): Promise<SnapshotResult> => ({ ok: false, code: "RATE_LIMITED", resetAt: "x" }));
    const r = await sharedSnapshot(store, "ana", now(), fail);
    expect(fail).toHaveBeenCalledTimes(1);
    expect(r.ok).toBe(true);
  });

  test("usuário inexistente fica guardado por 1 hora, erro passageiro não", async () => {
    const { store, now, advance } = setup();
    const missing = vi.fn(async (): Promise<SnapshotResult> => ({ ok: false, code: "USER_NOT_FOUND" }));
    await sharedSnapshot(store, "x", now(), missing);
    expect(await sharedSnapshot(store, "x", now(), missing)).toEqual({ ok: false, code: "USER_NOT_FOUND" });
    expect(missing).toHaveBeenCalledTimes(1);
    advance(H + 1000);
    await sharedSnapshot(store, "x", now(), missing);
    expect(missing).toHaveBeenCalledTimes(2);

    const upstream = vi.fn(async (): Promise<SnapshotResult> => ({ ok: false, code: "UPSTREAM" }));
    await sharedSnapshot(store, "y", now(), upstream);
    await sharedSnapshot(store, "y", now(), upstream);
    expect(upstream).toHaveBeenCalledTimes(2);
  });

  test("Redis fora do ar não derruba a busca", async () => {
    const { now } = setup();
    const broken = { get: async () => { throw new Error("down"); }, set: async () => { throw new Error("down"); } } as unknown as Kv;
    const r = await sharedSnapshot(broken, "ana", now(), async () => ({ ok: true, snapshot: snap(now().toISOString()) }));
    expect(r.ok).toBe(true);
  });
});

describe("lock por login", () => {
  test("buscas simultâneas do mesmo login chamam o GitHub uma vez e recebem a mesma carta", async () => {
    const { store, now } = setup();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const fetch = vi.fn(async (): Promise<SnapshotResult> => {
      await gate;
      return { ok: true, snapshot: snap(now().toISOString()) };
    });
    const all = Array.from({ length: 50 }, () => sharedSnapshot(store, "ana", now(), fetch, { sleep: async () => {} }));
    release();
    const results = await Promise.all(all);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(new Set(results.map((r) => JSON.stringify(r))).size).toBe(1);
  });

  test("sem o lock, espera o snapshot de quem está buscando", async () => {
    const { store, now } = setup();
    await store.set("lock:ana", "1", 30);
    const fetch = vi.fn(async (): Promise<SnapshotResult> => ({ ok: false, code: "UPSTREAM" }));
    let waits = 0;
    const sleep = async () => {
      if (++waits === 3) await store.set("snap:ana", JSON.stringify({ ok: true, snapshot: snap(now().toISOString()) }), 60);
    };
    const r = await sharedSnapshot(store, "ana", now(), fetch, { sleep });
    expect(r.ok).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("lock preso por mais de 5 segundos: busca mesmo assim", async () => {
    const { store, now } = setup();
    await store.set("lock:ana", "1", 30);
    const sleep = vi.fn(async () => {});
    const fetch = vi.fn(async (): Promise<SnapshotResult> => ({ ok: true, snapshot: snap(now().toISOString()) }));
    expect((await sharedSnapshot(store, "ana", now(), fetch, { sleep })).ok).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledTimes(20);
  });

  test("solta o lock depois de buscar, inclusive quando a busca falha", async () => {
    const { store, now } = setup();
    await sharedSnapshot(store, "ana", now(), async () => ({ ok: false, code: "UPSTREAM" }));
    expect(await store.get("lock:ana")).toBeNull();
    await expect(sharedSnapshot(store, "bia", now(), async () => { throw new Error("boom"); })).rejects.toThrow("boom");
    expect(await store.get("lock:bia")).toBeNull();
  });
});

describe("sharedHistory", () => {
  test("guarda o histórico por conjunto de anos", async () => {
    const { store } = setup();
    const fetch = vi.fn(async () => ({ years: [] } as unknown as HistorySnapshot));
    await sharedHistory(store, "ana", [2024, 2025], fetch);
    await sharedHistory(store, "ana", [2024, 2025], fetch);
    await sharedHistory(store, "ana", [2025], fetch);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("falha não é guardada", async () => {
    const { store } = setup();
    const fetch = vi.fn(async () => null);
    await sharedHistory(store, "ana", [2025], fetch);
    await sharedHistory(store, "ana", [2025], fetch);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

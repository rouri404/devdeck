import { describe, expect, test, vi } from "vitest";
import { memoryKv } from "@/lib/store/kv";
import { memoryMatchRepo } from "@/lib/match/repo";
import { createTable, createTraining, joinMatch, pingMatch, playCard, readMatch, readyMatch, type MatchDeps } from "@/lib/match/service";
import { DAILY_QUOTA } from "@/lib/duel/service";
import { makeCard } from "../helpers/card";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const ana = makeCard("ana", "web", flat(60));
const bia = makeCard("bia", "dados", flat(40));

function deps(start = Date.UTC(2026, 11, 7, 12)) {
  let t = start;
  const changed = vi.fn(async () => {});
  const repo = memoryMatchRepo();
  const kv = memoryKv(() => t);
  const d: MatchDeps = { kv, repo, notifier: { changed }, now: () => t };
  return { d, changed, repo, kv, advance: (ms: number) => (t += ms), now: () => t };
}
const okv = <T,>(r: { ok: true; view: T } | { ok: false; error: string }) => {
  if (!r.ok) throw new Error(r.error);
  return r.view;
};

async function live() {
  const x = deps();
  const v = okv(await createTable(x.d, ana));
  okv(await joinMatch(x.d, v.id, bia));
  okv(await readyMatch(x.d, v.id, "bia"));
  okv(await readyMatch(x.d, v.id, "ana"));
  x.advance(3_000);
  return { ...x, id: v.id };
}

describe("serviço da luta", () => {
  test("cota diária vale para mesas e treinos", async () => {
    const x = deps();
    for (let i = 0; i < DAILY_QUOTA; i++) okv(i % 2 ? await createTable(x.d, ana) : await createTraining(x.d, ana, bia));
    expect(await createTable(x.d, ana)).toEqual({ ok: false, error: "QUOTA" });
  });

  test("jogadas simultâneas resolvem a rodada uma vez", async () => {
    const x = await live();
    const va = okv(await readMatch(x.d, x.id, "ana"));
    const vb = okv(await readMatch(x.d, x.id, "bia"));
    const [ra, rb] = await Promise.all([playCard(x.d, x.id, "ana", va.hand[0].id), playCard(x.d, x.id, "bia", vb.hand[0].id)]);
    expect(ra.ok && rb.ok).toBe(true);
    const after = okv(await readMatch(x.d, x.id, "ana"));
    expect(after.rounds).toHaveLength(1);
    expect(after.hand).toHaveLength(5);
    expect(okv(await readMatch(x.d, x.id, "bia")).hand).toHaveLength(5);
  });

  test("trava presa devolve OCUPADO sem mudar o estado", async () => {
    const x = await live();
    const before = okv(await readMatch(x.d, x.id, "ana"));
    await x.kv.setnx(`match-lock:${x.id}`, "outro", 5);
    expect(await playCard(x.d, x.id, "ana", before.hand[0].id)).toEqual({ ok: false, error: "OCUPADO" });
    await x.kv.del(`match-lock:${x.id}`);
    expect(okv(await readMatch(x.d, x.id, "ana")).youPlayed).toBeNull();
  });

  test("o fim grava uma vez; mesa expirada não grava", async () => {
    const x = await live();
    let v = okv(await readMatch(x.d, x.id, "ana"));
    while (v.status === "jogando") {
      x.advance(100);
      const vb = okv(await readMatch(x.d, x.id, "bia"));
      okv(await playCard(x.d, x.id, "ana", v.hand[0].id));
      v = okv(await playCard(x.d, x.id, "bia", vb.hand[0].id));
      v = okv(await readMatch(x.d, x.id, "ana"));
    }
    expect(v.status).toBe("fim");
    await readMatch(x.d, x.id, "ana");
    expect(await x.repo.recent("ana", 10)).toHaveLength(1);

    const y = deps();
    const t = okv(await createTable(y.d, ana));
    y.advance(20_000);
    expect(okv(await readMatch(y.d, t.id, null)).status).toBe("expirada");
    expect(await y.repo.recent("ana", 10)).toHaveLength(0);
  });

  test("avisa a cada mudança e nunca numa leitura parada", async () => {
    const x = await live();
    x.changed.mockClear();
    await readMatch(x.d, x.id, "ana");
    expect(x.changed).toHaveBeenCalledTimes(1);
    await readMatch(x.d, x.id, "ana");
    await pingMatch(x.d, x.id, "ana");
    expect(x.changed).toHaveBeenCalledTimes(1);
    const v = okv(await readMatch(x.d, x.id, "ana"));
    await playCard(x.d, x.id, "ana", v.hand[0].id);
    expect(x.changed).toHaveBeenCalledTimes(2);
    expect(x.changed).toHaveBeenLastCalledWith(x.id, expect.any(Number));
  });

  test("erros", async () => {
    const x = deps();
    expect(await readMatch(x.d, "nada", "ana")).toEqual({ ok: false, error: "NOT_FOUND" });
    const v = okv(await createTable(x.d, ana));
    expect(await joinMatch(x.d, v.id, ana)).toEqual({ ok: false, error: "PROPRIA" });
  });

  test("trava de outro dono não é apagada", async () => {
    const x = await live();
    const v = okv(await readMatch(x.d, x.id, "ana"));
    const kv = x.d.kv;
    x.d.kv = { ...kv, get: async (k: string) => { const r = await kv.get(k); if (k === `match:${x.id}`) await kv.set(`match-lock:${x.id}`, "outro", 5); return r; } };
    okv(await playCard(x.d, x.id, "ana", v.hand[0].id));
    expect(await kv.get(`match-lock:${x.id}`)).toBe("outro");
  });

  test("aviso sai depois de soltar a trava", async () => {
    const x = await live();
    const v = okv(await readMatch(x.d, x.id, "ana"));
    let held: string | null = "nao-chamado";
    x.d.notifier = { changed: async () => { held = await x.kv.get(`match-lock:${x.id}`); } };
    okv(await playCard(x.d, x.id, "ana", v.hand[0].id));
    expect(held).toBeNull();
  });

  test("gravação que falha é refeita na próxima leitura", async () => {
    const x = await live();
    let fail = true;
    const insert = x.repo.insert.bind(x.repo);
    x.d.repo = { ...x.repo, insert: async (s, at) => { if (fail) throw new Error("neon dormindo"); return insert(s, at); } };
    let now = x.now();
    for (let i = 0; i < 40; i++) {
      const va = okv(await readMatch(x.d, x.id, "ana"));
      if (va.status === "fim") break;
      const vb = okv(await readMatch(x.d, x.id, "bia"));
      if (!va.youPlayed) await playCard(x.d, x.id, "ana", va.hand[0].id);
      if (!vb.youPlayed) await playCard(x.d, x.id, "bia", vb.hand[0].id);
      now = x.advance(100);
    }
    expect(okv(await readMatch(x.d, x.id, "ana")).status).toBe("fim");
    expect((await x.repo.record("ana")).v + (await x.repo.record("ana")).d + (await x.repo.record("ana")).e).toBe(0);
    fail = false;
    okv(await readMatch(x.d, x.id, null));
    const r = await x.repo.record("ana");
    expect(r.v + r.d + r.e).toBe(1);
    okv(await readMatch(x.d, x.id, null));
    const r2 = await x.repo.record("ana");
    expect(r2.v + r2.d + r2.e).toBe(1);
    void now;
  });
});

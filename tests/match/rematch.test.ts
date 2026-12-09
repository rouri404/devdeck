import { expect, test, vi } from "vitest";
import { memoryKv } from "@/lib/store/kv";
import { memoryMatchRepo } from "@/lib/match/repo";
import { createTable, createTraining, joinMatch, pingMatch, readMatch, readyMatch, rematchMatch, type MatchDeps } from "@/lib/match/service";
import { makeCard } from "../helpers/card";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const ana = makeCard("ana", "web", flat(60));
const bia = makeCard("bia", "dados", flat(40));

async function finished() {
  let t = Date.UTC(2026, 11, 9, 12);
  const repo = memoryMatchRepo();
  const d: MatchDeps = { kv: memoryKv(() => t), repo, notifier: { changed: vi.fn(async () => {}) }, now: () => t };
  const made = await createTable(d, ana);
  if (!made.ok) throw new Error(made.error);
  const id = made.view.id;
  await joinMatch(d, id, bia);
  await readyMatch(d, id, "bia");
  await readyMatch(d, id, "ana");
  t += 20_000;
  await pingMatch(d, id, "ana");
  t += 20_000;
  const end = await readMatch(d, id, "ana");
  if (!end.ok || end.view.status !== "fim") throw new Error("a luta devia ter acabado");
  return { d, id, repo, advance: (ms: number) => (t += ms) };
}

test("revanche precisa dos dois e reinicia a mesma mesa", async () => {
  const { d, id } = await finished();
  const first = await rematchMatch(d, id, "ana");
  if (!first.ok) throw new Error(first.error);
  expect(first.view.status).toBe("fim");
  expect(first.view.rematch).toEqual({ a: true, b: false });
  expect((await rematchMatch(d, id, "ana")).ok).toBe(true);

  const second = await rematchMatch(d, id, "bia");
  if (!second.ok) throw new Error(second.error);
  const v = second.view;
  expect(v.id).toBe(id);
  expect(v.status).toBe("contagem");
  expect(v.game).toBe(2);
  expect(v.rematch).toBeNull();
  expect(v.rounds).toEqual([]);
  expect(v.winner).toBeNull();
  expect(v.ready).toEqual({ a: false, b: false });
  expect(v.hand).toHaveLength(5);
  expect(v.players.a.kept).toEqual([]);
});

test("cada partida da mesma mesa entra no cartel", async () => {
  const { d, id, repo, advance } = await finished();
  await rematchMatch(d, id, "ana");
  await rematchMatch(d, id, "bia");
  await readyMatch(d, id, "bia");
  await readyMatch(d, id, "ana");
  advance(20_000);
  await pingMatch(d, id, "bia");
  advance(20_000);
  const end = await readMatch(d, id, "bia");
  expect(end.ok && end.view.status).toBe("fim");
  expect(await repo.record("ana")).toEqual({ v: 1, d: 1, e: 0 });
});

test("só jogador pede revanche, e só depois do fim", async () => {
  const { d, id } = await finished();
  expect(await rematchMatch(d, id, "carla")).toEqual({ ok: false, error: "NAO_E_JOGADOR" });
  const t = Date.UTC(2026, 11, 9, 12);
  const fresh: MatchDeps = { ...d, kv: memoryKv(() => t), now: () => t };
  const made = await createTable(fresh, ana);
  if (!made.ok) throw new Error(made.error);
  await joinMatch(fresh, made.view.id, bia);
  expect(await rematchMatch(fresh, made.view.id, "ana")).toEqual({ ok: false, error: "FORA" });
});

test("placar da mesa soma as lutas anteriores e conta a que acabou", async () => {
  const { d, id } = await finished();
  const end = await readMatch(d, id, "ana");
  if (!end.ok) throw new Error(end.error);
  const total = (s: { a: number; b: number; e: number }) => s.a + s.b + s.e;
  expect(total(end.view.series)).toBe(1);
  await rematchMatch(d, id, "ana");
  const next = await rematchMatch(d, id, "bia");
  if (!next.ok) throw new Error(next.error);
  expect(next.view.status).toBe("contagem");
  expect(next.view.series).toEqual(end.view.series);
});

test("placar acumula em várias revanches", async () => {
  const { d, id, advance } = await finished();
  const total = (s: { a: number; b: number; e: number }) => s.a + s.b + s.e;
  for (let game = 1; game <= 4; game++) {
    const end = await readMatch(d, id, "ana");
    if (!end.ok) throw new Error(end.error);
    expect(end.view.status).toBe("fim");
    expect(total(end.view.series)).toBe(game);
    if (game === 4) break;
    await rematchMatch(d, id, "ana");
    const next = await rematchMatch(d, id, "bia");
    if (!next.ok) throw new Error(next.error);
    await readyMatch(d, id, "bia");
    await readyMatch(d, id, "ana");
    advance(20_000);
    await pingMatch(d, id, "ana");
    advance(20_000);
  }
});

test("revanche no treino reinicia na hora, na mesma mesa, e soma o placar", async () => {
  let t = Date.UTC(2026, 11, 9, 12);
  const d: MatchDeps = { kv: memoryKv(() => t), repo: memoryMatchRepo(), notifier: { changed: vi.fn(async () => {}) }, now: () => t };
  const made = await createTraining(d, ana, bia);
  if (!made.ok) throw new Error(made.error);
  const id = made.view.id;
  const toEnd = async () => {
    for (let i = 0; i < 60; i++) {
      t += 20_000;
      const r = await pingMatch(d, id, "ana");
      if (r.ok && r.view.status === "fim") return r.view;
    }
    throw new Error("o treino devia ter acabado");
  };
  const first = await toEnd();
  expect(first.game).toBe(1);
  const again = await rematchMatch(d, id, "ana");
  if (!again.ok) throw new Error(again.error);
  expect(again.view).toMatchObject({ id, status: "contagem", game: 2, rounds: [] });
  expect(again.view.series.a + again.view.series.b + again.view.series.e).toBe(1);
  const second = await toEnd();
  expect(second.series.a + second.series.b + second.series.e).toBe(2);
});

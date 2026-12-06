import { beforeEach, describe, expect, test } from "vitest";
import { memoryKv } from "@/lib/store/kv";
import { memoryDuelRepo } from "@/lib/duel/repo";
import { acceptDuel, createDuel, DAILY_QUOTA, duelExists, getDuel, getRecord, listDuels, waitingFor, type DuelDeps } from "@/lib/duel/service";
import type { Hand } from "@/lib/rules/duel";
import { DECK } from "../helpers/card";

const now = new Date("2026-12-06T12:00:00Z");
const carla = DECK[0];
const bruno = DECK[1];
const hand: Hand = ["velocidade", "sinergia", "carisma"];
let store: DuelDeps;
beforeEach(() => { store = { repo: memoryDuelRepo(), kv: memoryKv(() => now.getTime()) }; });

describe("createDuel", () => {
  test("desafio fica pendente e aparece na lista dos dois", async () => {
    const r = await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "Bruno-OSS", now, id: "abc123" });
    expect(r.ok && r.duel.status).toBe("pendente");
    expect((await listDuels(store, "carla-meetup", now)).map((d) => d.id)).toEqual(["abc123"]);
    expect((await listDuels(store, "bruno-oss", now)).map((d) => d.id)).toEqual(["abc123"]);
  });

  test("treino resolve na hora com o oponente no automático e não entra no cartel", async () => {
    const r = await createDuel(store, { challenger: carla, hand, mode: "treino", opponentLogin: "bruno-oss", opponent: bruno, now, id: "t1t1t1" });
    expect(r.ok && r.duel.status).toBe("concluido");
    expect(r.ok && r.duel.result?.rounds).toHaveLength(3);
    expect(await getRecord(store, "carla-meetup")).toEqual({ v: 0, d: 0, e: 0 });
    expect(await listDuels(store, "bruno-oss", now)).toEqual([]);
  });

  test("recusa mão inválida, desafiar a si mesmo e passar da cota diária", async () => {
    expect(await createDuel(store, { challenger: carla, hand: ["poder", "poder", "carisma"], mode: "desafio", opponentLogin: "bruno-oss", now })).toEqual({ ok: false, error: "HAND" });
    expect(await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "CARLA-meetup", now })).toEqual({ ok: false, error: "SELF" });
    for (let i = 0; i < DAILY_QUOTA; i++) await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now });
    expect(await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now })).toEqual({ ok: false, error: "QUOTA" });
  });
});

describe("Redis fora do ar", () => {
  test("a cota fica liberada e o duelo é criado mesmo assim", async () => {
    const broken = { ...memoryKv(), incr: async () => { throw new Error("redis fora"); }, set: async () => { throw new Error("redis fora"); } };
    const r = await createDuel({ repo: store.repo, kv: broken }, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now, id: "r3d1s0" });
    expect(r.ok).toBe(true);
    expect(await getDuel(store, "r3d1s0", now)).not.toBeNull();
  });
});

describe("acceptDuel", () => {
  const open = () => createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now, id: "duelo1" });

  test("só o oponente responde, e o resultado entra no cartel dos dois", async () => {
    await open();
    expect(await acceptDuel(store, { id: "duelo1", viewer: "carla-meetup", card: carla, hand, now })).toEqual({ ok: false, error: "NOT_OPPONENT" });
    const r = await acceptDuel(store, { id: "duelo1", viewer: "Bruno-OSS", card: bruno, hand: ["poder", "constancia", "velocidade"], now });
    expect(r.ok && r.duel.status).toBe("concluido");
    const w = r.ok ? r.duel.result!.winner : null;
    const rec = [await getRecord(store, "carla-meetup"), await getRecord(store, "bruno-oss")];
    if (w === "b") expect(rec).toEqual([{ v: 0, d: 1, e: 0 }, { v: 1, d: 0, e: 0 }]);
    if (w === "a") expect(rec).toEqual([{ v: 1, d: 0, e: 0 }, { v: 0, d: 1, e: 0 }]);
  });

  test("não responde duas vezes nem depois de expirar", async () => {
    await open();
    await acceptDuel(store, { id: "duelo1", viewer: "bruno-oss", card: bruno, hand, now });
    expect(await acceptDuel(store, { id: "duelo1", viewer: "bruno-oss", card: bruno, hand, now })).toEqual({ ok: false, error: "NOT_PENDING" });

    await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now, id: "duelo2" });
    const later = new Date(now.getTime() + 8 * 864e5);
    expect((await getDuel(store, "duelo2", later))?.status).toBe("expirado");
    expect(await acceptDuel(store, { id: "duelo2", viewer: "bruno-oss", card: bruno, hand, now: later })).toEqual({ ok: false, error: "EXPIRED" });
  });

  test("duas respostas ao mesmo tempo: só uma vale", async () => {
    await open();
    const a = acceptDuel(store, { id: "duelo1", viewer: "bruno-oss", card: bruno, hand, now });
    const b = acceptDuel(store, { id: "duelo1", viewer: "bruno-oss", card: bruno, hand: ["poder", "constancia", "velocidade"], now });
    const rs = await Promise.all([a, b]);
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(rs.find((r) => !r.ok)).toEqual({ ok: false, error: "NOT_PENDING" });
    const rec = await getRecord(store, "bruno-oss");
    expect(rec.v + rec.d + rec.e).toBe(1);
  });

  test("id desconhecido ou malformado", async () => {
    expect(await acceptDuel(store, { id: "nao-existe", viewer: "bruno-oss", card: bruno, hand, now })).toEqual({ ok: false, error: "NOT_FOUND" });
    expect(await getDuel(store, "../../etc", now)).toBeNull();
  });
});

describe("waitingFor", () => {
  test("conta só os desafios pendentes em que o dev é o desafiado", async () => {
    await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now, id: "w1w1w1" });
    await createDuel(store, { challenger: bruno, hand, mode: "desafio", opponentLogin: "carla-meetup", now, id: "w2w2w2" });
    expect(await waitingFor(store, "Bruno-OSS", now)).toBe(1);
    await acceptDuel(store, { id: "w1w1w1", viewer: "bruno-oss", card: bruno, hand, now });
    expect(await waitingFor(store, "bruno-oss", now)).toBe(0);
  });
});

describe("duelExists", () => {
  test("só existe com id válido e duelo guardado", async () => {
    await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now, id: "e1e1e1" });
    expect(await duelExists(store, "e1e1e1")).toBe(true);
    expect(await duelExists(store, "naoexiste123")).toBe(false);
    expect(await duelExists(store, "../etc")).toBe(false);
    expect(await duelExists(store, "")).toBe(false);
  });

  test("guarda a resposta no Redis para não consultar o banco a cada visita", async () => {
    await createDuel(store, { challenger: carla, hand, mode: "desafio", opponentLogin: "bruno-oss", now, id: "e2e2e2" });
    await duelExists(store, "e2e2e2");
    await duelExists(store, "naoexiste123");
    const offline = { ...store, repo: { ...store.repo, get: async () => { throw new Error("banco fora"); } } };
    expect(await duelExists(offline, "e2e2e2")).toBe(true);
    expect(await duelExists(offline, "naoexiste123")).toBe(false);
  });
});

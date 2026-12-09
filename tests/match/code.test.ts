import { describe, expect, test, vi } from "vitest";
import { memoryKv } from "@/lib/store/kv";
import { memoryMatchRepo } from "@/lib/match/repo";
import { CODE_RE, createTable, createTraining, findByCode, joinMatch, normalizeCode, type MatchDeps } from "@/lib/match/service";
import { makeCard } from "../helpers/card";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const ana = makeCard("ana", "web", flat(60));
const bia = makeCard("bia", "dados", flat(40));

function deps() {
  let t = Date.UTC(2026, 11, 8, 12);
  const kv = memoryKv(() => t);
  const d: MatchDeps = { kv, repo: memoryMatchRepo(), notifier: { changed: vi.fn(async () => {}) }, now: () => t };
  return { d, kv, advance: (ms: number) => (t += ms) };
}

describe("código da mesa", () => {
  test("normaliza o que a pessoa digita", () => {
    expect(normalizeCode(" k7q-m4p ")).toBe("K7QM4P");
    expect(normalizeCode("k7q m4p")).toBe("K7QM4P");
    expect(normalizeCode("K7QM4")).toBeNull();
    expect(normalizeCode("K7QM4PX")).toBeNull();
    expect(normalizeCode("O0I1L5")).toBeNull();
    expect(normalizeCode("")).toBeNull();
  });

  test("a mesa de desafio nasce com um código que leva até ela", async () => {
    const { d } = deps();
    const r = await createTable(d, ana);
    if (!r.ok) throw new Error(r.error);
    expect(r.view.code).toMatch(CODE_RE);
    expect(await findByCode(d, r.view.code!.toLowerCase())).toBe(r.view.id);
    expect(await findByCode(d, "ZZZZZZ")).toBeNull();
    expect(await findByCode(d, "nada")).toBeNull();
  });

  test("o código some da tela quando a luta começa; mesa abandonada o invalida", async () => {
    const { d, advance } = deps();
    const r = await createTable(d, ana);
    if (!r.ok) throw new Error(r.error);
    const j = await joinMatch(d, r.view.id, bia);
    if (!j.ok) throw new Error(j.error);
    expect(j.view.code).toBeNull();
    expect(await findByCode(d, r.view.code!)).toBe(r.view.id);
    const r2 = await createTable(d, bia);
    if (!r2.ok) throw new Error(r2.error);
    advance(11 * 60_000);
    expect(await findByCode(d, r2.view.code!)).toBeNull();
  });

  test("treino não tem código", async () => {
    const { d } = deps();
    const r = await createTraining(d, ana, bia);
    if (!r.ok) throw new Error(r.error);
    expect(r.view.code).toBeNull();
  });
});

describe("rota /join", () => {
  test("código válido vai para a mesa, inválido volta para Batalhas", async () => {
    const { d } = deps();
    vi.doMock("@/lib/match/deps", () => ({ matchDeps: () => d }));
    const { GET } = await import("@/app/join/route");
    const r = await createTable(d, ana);
    if (!r.ok) throw new Error(r.error);
    const req = (q: string) => {
      const url = `http://localhost:3000/join?code=${encodeURIComponent(q)}`;
      return Object.assign(new Request(url), { nextUrl: new URL(url) }) as never;
    };
    const ok = await GET(req(r.view.code!.toLowerCase()));
    expect(ok.status).toBe(303);
    expect(ok.headers.get("location")).toMatch(new RegExp(`/match/${r.view.id}$`));
    const bad = await GET(req("ZZZZZZ"));
    expect(bad.headers.get("location")).toMatch(/\/battle\?code=invalid#entrar$/);
    vi.doUnmock("@/lib/match/deps");
  });
});

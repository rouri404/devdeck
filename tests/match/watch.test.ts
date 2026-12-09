import { describe, expect, test, vi } from "vitest";
import { memoryKv } from "@/lib/store/kv";
import { memoryMatchRepo } from "@/lib/match/repo";
import { ablyToken, fxChannel } from "@/lib/match/ably";
import { createTable, findByCode, joinMatch, playCard, readMatch, readyMatch, type MatchDeps } from "@/lib/match/service";
import { makeCard } from "../helpers/card";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const ana = makeCard("ana", "web", flat(60));
const bia = makeCard("bia", "dados", flat(40));

function deps() {
  let t = Date.UTC(2026, 11, 9, 12);
  const d: MatchDeps = { kv: memoryKv(() => t), repo: memoryMatchRepo(), notifier: { changed: vi.fn(async () => {}) }, now: () => t };
  return { d, advance: (ms: number) => (t += ms) };
}
async function playing() {
  const x = deps();
  const r = await createTable(x.d, ana);
  if (!r.ok) throw new Error(r.error);
  const { id, code } = r.view;
  await joinMatch(x.d, id, bia);
  await readyMatch(x.d, id, "bia");
  await readyMatch(x.d, id, "ana");
  x.advance(4000);
  return { ...x, id, code: code! };
}

describe("assistir", () => {
  test("quem assiste sabe quem já jogou, sem ver carta nenhuma", async () => {
    const { d, id } = await playing();
    const mine = await readMatch(d, id, "ana");
    if (!mine.ok) throw new Error(mine.error);
    const card = mine.view.hand[0];
    await playCard(d, id, "ana", card.id);
    const seen = await readMatch(d, id, "carla");
    if (!seen.ok) throw new Error(seen.error);
    expect(seen.view.you).toBeNull();
    expect(seen.view.played).toEqual({ a: true, b: false });
    expect(seen.view.hand).toEqual([]);
    expect(seen.view.youPlayed).toBeNull();
    expect(JSON.stringify(seen.view)).not.toContain(card.id);
  });

  test("o código continua levando à mesa durante a luta, mesmo depois de 10 minutos", async () => {
    const { d, id, code, advance } = await playing();
    expect(await findByCode(d, code)).toBe(id);
    advance(11 * 60_000);
    await d.kv.get("nada");
    const s = await readMatch(d, id, null);
    expect(await findByCode(d, code)).toBe(s.ok && s.view.status !== "fim" && s.view.status !== "expirada" ? id : null);
  });
});

describe("token de quem assiste", () => {
  const f = () => vi.fn(async () => Response.json({ token: "t", expires: 1 }));
  const body = (m: ReturnType<typeof f>) => JSON.parse(String((m.mock.calls[0] as unknown as [string, RequestInit])[1].body));

  test("com login publica só no canal de efeitos", async () => {
    const m = f();
    await ablyToken("a.b:c", "carla", "abc123", m as unknown as typeof fetch);
    expect(fxChannel("abc123")).toBe("devdeck:match:abc123:fx");
    expect(JSON.parse(body(m).capability)).toEqual({ "devdeck:match:abc123": ["subscribe"], "devdeck:match:abc123:fx": ["publish", "subscribe"] });
    expect(body(m).clientId).toBe("carla");
  });

  test("sem login só ouve", async () => {
    const m = f();
    await ablyToken("a.b:c", null, "abc123", m as unknown as typeof fetch);
    expect(JSON.parse(body(m).capability)).toEqual({ "devdeck:match:abc123": ["subscribe"], "devdeck:match:abc123:fx": ["subscribe"] });
    expect(body(m).clientId).toMatch(/^visitante:[0-9a-f]{12}$/);
  });
});

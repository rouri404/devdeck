import { describe, expect, test } from "vitest";
import {
  ABANDON_MS, COUNTDOWN_MS, HOST_WINDOW_MS, READY_MS, ROUND_MS, TABLE_MS,
  botPick, join, markReady, openTable, ping, play, startTraining, tick, viewFor, type MatchState,
} from "@/lib/match/engine";
import { makeCard } from "../helpers/card";

const flat = (v: number) => ({ poder: v, constancia: v, velocidade: v, sinergia: v, versatilidade: v, carisma: v });
const ana = makeCard("ana", "web", flat(60));
const bia = makeCard("bia", "dados", flat(40));
const T0 = 1_000_000;

function started(): MatchState {
  const s = markReady(markReady(join(openTable("m1", ana, T0), bia, T0 + 1000) as MatchState, "bia", T0 + 1100), "ana", T0 + 1200);
  return tick(s, s.startsAt!);
}
const ok = (r: MatchState | string): MatchState => {
  if (typeof r === "string") throw new Error(r);
  return r;
};
const allIds = (s: MatchState) =>
  [s.a, s.b!].flatMap((x) => [...x.hand, ...x.deck, ...x.kept, ...(x.played ? [x.played] : [])].map((c) => `${x.login}:${c.id}`));

describe("mesa", () => {
  test("abre, recusa o criador e fecha sem sinal do criador", () => {
    const s = openTable("m1", ana, T0);
    expect(s.status).toBe("aberta");
    expect(join(s, ana, T0 + 10)).toBe("PROPRIA");
    expect(join(s, bia, T0 + HOST_WINDOW_MS + 1)).toBe("FECHADA");
    expect(join(ping(s, "ana", T0 + 10_000), bia, T0 + HOST_WINDOW_MS + 1)).not.toBe("FECHADA");
  });

  test("expira pela idade ou sem sinal", () => {
    const s = openTable("m1", ana, T0);
    expect(tick(s, T0 + HOST_WINDOW_MS + 1).status).toBe("expirada");
    let k = s;
    for (let t = T0; t < T0 + TABLE_MS; t += 10_000) k = ping(k, "ana", t);
    expect(tick(k, T0 + TABLE_MS + 1).status).toBe("expirada");
  });

  test("aceitar distribui as mãos e a contagem começa quando os dois estão prontos", () => {
    const j = ok(join(openTable("m1", ana, T0), bia, T0 + 1000));
    expect(j.status).toBe("contagem");
    const s = markReady(markReady(j, "bia", T0 + 1000), "ana", T0 + 1000);
    expect(s.startsAt).toBe(T0 + 1000 + COUNTDOWN_MS);
    for (const seat of [s.a, s.b!]) {
      expect(seat.hand).toHaveLength(5);
      expect(seat.deck).toHaveLength(10);
    }
    expect(join(s, makeCard("cai", "web", flat(1)), T0 + 1001)).toBe("CHEIA");
    expect(tick(s, s.startsAt! - 1).status).toBe("contagem");
    const g = tick(s, s.startsAt!);
    expect(g.status).toBe("jogando");
    expect(g.roundEndsAt).toBe(s.startsAt! + ROUND_MS);
  });
});

describe("prontos", () => {
  const joined = () => join(openTable("m1", ana, T0), bia, T0 + 1000) as MatchState;

  test("depois do aceite os dois precisam apertar pronto", () => {
    const s = joined();
    expect(s.status).toBe("contagem");
    expect(s.startsAt).toBeNull();
    expect(viewFor(s, "bia").ready).toEqual({ a: false, b: false });
    expect(viewFor(s, "bia").readyEndsAt).toBe(T0 + 1000 + READY_MS);
    expect(tick(s, T0 + 10_000).status).toBe("contagem");
    expect(play(s, "bia", s.b!.hand[0].id, T0 + 2000)).toBe("FORA");
    const one = markReady(s, "bia", T0 + 3000);
    expect(one.startsAt).toBeNull();
    expect(viewFor(one, "ana").ready).toEqual({ a: false, b: true });
  });

  test("com os dois prontos a contagem começa a partir do segundo pronto", () => {
    const r = markReady(markReady(joined(), "bia", T0 + 2000), "ana", T0 + 4000);
    expect(r.startsAt).toBe(T0 + 4000 + COUNTDOWN_MS);
    expect(viewFor(r, "ana").ready).toBeNull();
    expect(viewFor(r, "ana").readyEndsAt).toBeNull();
    expect(tick(r, T0 + 4000 + COUNTDOWN_MS).status).toBe("jogando");
  });

  test("pronto de novo não reinicia a contagem, e quem não joga não marca pronto", () => {
    const r = markReady(markReady(joined(), "bia", T0 + 2000), "ana", T0 + 4000);
    expect(markReady(r, "ana", T0 + 5000).startsAt).toBe(r.startsAt);
    expect(markReady(r, "bia", T0 + 5000).startsAt).toBe(r.startsAt);
    expect(markReady(joined(), "cid", T0 + 4000).ready).toEqual({ a: false, b: false });
  });

  test("sem confirmação a mesa expira", () => {
    const s = joined();
    expect(tick(s, T0 + 1000 + READY_MS).status).toBe("contagem");
    expect(tick(s, T0 + 1000 + READY_MS + 1).status).toBe("expirada");
  });

  test("treino começa sem esperar", () => {
    const s = startTraining("t1", ana, bia, T0);
    expect(s.startsAt).toBe(T0 + COUNTDOWN_MS);
    expect(viewFor(s, "ana").ready).toBeNull();
  });

  test("estado antigo com a contagem marcada segue normal", () => {
    const old = { ...joined(), startsAt: T0 + 1000 + COUNTDOWN_MS, ready: undefined, joinedAt: undefined };
    expect(tick(old, T0 + 1000 + COUNTDOWN_MS).status).toBe("jogando");
  });
});

describe("rodadas", () => {
  test("erros de jogada", () => {
    const pre = ok(join(openTable("m1", ana, T0), bia, T0 + 1000));
    expect(play(pre, "ana", pre.a.hand[0].id, T0 + 1001)).toBe("FORA");
    const s = started();
    const now = s.startsAt! + 10;
    expect(play(s, "zed", s.a.hand[0].id, now)).toBe("NAO_E_JOGADOR");
    expect(play(s, "ana", "nada-9", now)).toBe("CARTA");
    const once = ok(play(s, "ana", s.a.hand[0].id, now));
    expect(play(once, "ana", once.a.hand[1].id, now)).toBe("JA_JOGOU");
  });

  test("os dois jogam e a rodada resolve", () => {
    const s = started();
    const now = s.startsAt! + 10;
    const r = ok(play(ok(play(s, "ana", s.a.hand[0].id, now)), "bia", s.b!.hand[0].id, now + 5));
    expect(r.rounds).toHaveLength(1);
    expect(r.version).toBeGreaterThan(s.version);
    expect(r.a.hand).toHaveLength(5);
    expect(r.b!.hand).toHaveLength(5);
    expect(r.a.played).toBeNull();
    expect(r.roundEndsAt).toBe(now + 5 + ROUND_MS);
    const w = r.rounds[0].winner;
    if (w !== "empate") expect(r[w]!.kept).toEqual([r.rounds[0][w]]);
    const ids = allIds(r);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(w === "empate" ? 28 : 29);
  });

  test("prazo joga carta aleatória e jogada atrasada não quebra", () => {
    const s = started();
    const a1 = ok(play(s, "ana", s.a.hand[0].id, s.startsAt! + 10));
    const late = tick(a1, a1.roundEndsAt! + 1);
    expect(late.rounds).toHaveLength(1);
    expect(late.rounds[0].auto).toEqual({ a: false, b: true });
    expect(tick(a1, a1.roundEndsAt! + 1)).toEqual(late);
    const stale = late.b!.hand[0].id;
    expect(play(late, "bia", stale, a1.roundEndsAt! + 50, 0)).toBe("ATRASADA");
    expect(typeof play(late, "bia", stale, a1.roundEndsAt! + 50, 1)).not.toBe("string");
  });

  test("a mão sai de uma semente secreta, não do id e da carta", () => {
    const x = ok(join(openTable("m1", ana, T0, "semente-1"), bia, T0 + 1000));
    const y = ok(join(openTable("m1", ana, T0, "semente-2"), bia, T0 + 1000));
    expect(x.a.hand.map((c) => c.id)).not.toEqual(y.a.hand.map((c) => c.id));
    expect(openTable("m1", ana, T0).seed).not.toBe(openTable("m1", ana, T0).seed);
    expect(JSON.stringify(viewFor(x, "ana"))).not.toContain("semente-1");
  });

  test("termina por combinação ou por baralho", () => {
    let s = started();
    let now = s.startsAt!;
    while (s.status === "jogando") {
      now += 100;
      s = ok(play(s, "ana", s.a.hand[0].id, now));
      s = ok(play(s, "bia", s.b!.hand[0].id, now));
    }
    expect(s.status).toBe("fim");
    expect(["combo", "baralho"]).toContain(s.endedBy);
    if (s.endedBy === "baralho") expect(s.winner).toBe("empate");
    else expect(s.winner === "a" || s.winner === "b").toBe(true);
    expect(play(s, "ana", "teste-0", now + 1)).toBe("FORA");
  });
});

describe("abandono", () => {
  test("W.O. só depois de começar", () => {
    const pre = ok(join(openTable("m1", ana, T0), bia, T0 + 1000));
    expect(tick(pre, pre.startsAt! - 1).status).toBe("contagem");
    const s = started();
    const fresh = ping(s, "ana", s.startsAt! + ABANDON_MS);
    const wo = tick(fresh, s.startsAt! + ABANDON_MS + 1);
    expect(wo.status).toBe("fim");
    expect(wo.winner).toBe("a");
    expect(wo.endedBy).toBe("wo");
    expect(tick(s, s.startsAt! + ABANDON_MS + 1).status).toBe("expirada");
  });
});

describe("treino", () => {
  test("o computador joga junto e a luta termina", () => {
    let s = startTraining("t1", ana, bia, T0);
    expect(s.status).toBe("contagem");
    let now = s.startsAt!;
    s = tick(s, now);
    expect(botPick(s)).toBe(botPick(s));
    while (s.status === "jogando") {
      now += 100;
      s = ok(play(s, "ana", s.a.hand[0].id, now));
    }
    expect(s.status).toBe("fim");
    expect(tick(s, now + ABANDON_MS * 10).status).toBe("fim");
  });
});

describe("viewFor", () => {
  test("não mostra a mão nem a carta do oponente antes da revelação", () => {
    const s = started();
    const b1 = ok(play(s, "bia", s.b!.hand[2].id, s.startsAt! + 10));
    const v = viewFor(b1, "ana");
    const cards = (x: unknown) => (JSON.stringify(x).match(/"element":/g) ?? []).length;
    expect(cards(v)).toBe(5);
    expect(Object.keys(v.players.b!).sort()).toEqual(["avatarUrl", "deckCount", "handCount", "kept", "login", "name", "ovr", "played", "tier", "type"]);
    expect(v.players.b!.played).toBe(true);
    expect(v.you).toBe("a");
    expect(v.hand).toEqual(b1.a.hand);
    expect(v.youPlayed).toBeNull();
    expect(viewFor(b1, "ana")).toEqual(v);
    const out = viewFor(b1, null);
    expect(out.hand).toEqual([]);
    expect(out.you).toBeNull();
    expect(cards(out)).toBe(0);
    const both = ok(play(b1, "ana", b1.a.hand[0].id, s.startsAt! + 20));
    expect(cards(viewFor(both, "ana"))).toBe(5 + 2 + both.a.kept.length + both.b!.kept.length);
  });
});

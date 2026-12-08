import { describe, expect, test } from "vitest";
import { memoryKv, prefixedKv, redisEnv, upstashKv } from "@/lib/store/kv";

describe("memoryKv", () => {
  test("guarda, expira e conta", async () => {
    let t = 0;
    const s = memoryKv(() => t);
    await s.set("a", "1", 10);
    expect(await s.get("a")).toBe("1");
    t = 11_000;
    expect(await s.get("a")).toBeNull();
    expect(await s.incr("q", 60)).toBe(1);
    expect(await s.incr("q", 60)).toBe(2);
    t = 80_000;
    expect(await s.incr("q", 60)).toBe(1);
  });

  test("lista mais recente primeiro, cortada no limite", async () => {
    const s = memoryKv();
    for (const v of ["1", "2", "3", "4"]) await s.lpush("l", v, 3);
    expect(await s.lrange("l", 10)).toEqual(["4", "3", "2"]);
    expect(await s.lrange("l", 2)).toEqual(["4", "3"]);
  });

  test("hash com incremento", async () => {
    const s = memoryKv();
    await s.hincrby("r", "w", 1);
    await s.hincrby("r", "w", 1);
    await s.hincrby("r", "l", 1);
    expect(await s.hgetall("r")).toEqual({ w: "2", l: "1" });
  });
});

describe("lock", () => {
  test("setnx só grava se a chave não existe, expira e pode ser apagado", async () => {
    let t = 0;
    const s = memoryKv(() => t);
    expect(await s.setnx("lock:x", "1", 30)).toBe(true);
    expect(await s.setnx("lock:x", "1", 30)).toBe(false);
    t += 31_000;
    expect(await s.setnx("lock:x", "1", 30)).toBe(true);
    await s.del("lock:x");
    expect(await s.get("lock:x")).toBeNull();
  });

  test("delIf só apaga a trava do mesmo dono", async () => {
    const s = memoryKv(() => 0);
    await s.setnx("lock:y", "meu", 30);
    await s.delIf("lock:y", "outro");
    expect(await s.get("lock:y")).toBe("meu");
    await s.delIf("lock:y", "meu");
    expect(await s.get("lock:y")).toBeNull();
  });

  test("no Upstash usa SET NX EX e DEL", async () => {
    const bodies: string[][][] = [];
    const answers = ["OK", null, 1];
    const fake = (async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify([{ result: answers[bodies.length - 1] }]));
    }) as unknown as typeof fetch;
    const s = upstashKv("http://srh", "tok", fake);
    expect(await s.setnx("lock:x", "1", 30)).toBe(true);
    expect(await s.setnx("lock:x", "1", 30)).toBe(false);
    await s.del("lock:x");
    expect(bodies).toEqual([[["SET", "lock:x", "1", "NX", "EX", "30"]], [["SET", "lock:x", "1", "NX", "EX", "30"]], [["DEL", "lock:x"]]]);
  });
});

describe("upstashKv", () => {
  test("manda os comandos pelo pipeline com o token e lê os resultados", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const cmds = JSON.parse(String(init.body)) as string[][];
      const result = cmds[0][0] === "HGETALL" ? ["w", "3", "l", "1"] : cmds[0][0] === "LRANGE" ? ["x"] : "OK";
      return new Response(JSON.stringify(cmds.map((_, i) => ({ result: i === 0 ? result : 1 }))));
    }) as unknown as typeof fetch;
    const s = upstashKv("http://srh/", "tok", fake);
    await s.set("k", "v", 60);
    await s.lpush("l", "x", 30);
    expect(await s.hgetall("r")).toEqual({ w: "3", l: "1" });
    expect(calls[0].url).toBe("http://srh/pipeline");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(JSON.parse(String(calls[0].init.body))).toEqual([["SET", "k", "v", "EX", "60"]]);
    expect(JSON.parse(String(calls[1].init.body))).toEqual([["LPUSH", "l", "x"], ["LTRIM", "l", "0", "29"]]);
  });

  test("erro do Upstash vira exceção", async () => {
    const fake = (async () => new Response(JSON.stringify([{ error: "WRONGTYPE" }]))) as unknown as typeof fetch;
    await expect(upstashKv("http://srh", "t", fake).get("k")).rejects.toThrow("WRONGTYPE");
  });
});

describe("redisEnv", () => {
  test("aceita os nomes do Upstash e os que o marketplace da Vercel cria", () => {
    expect(redisEnv({ UPSTASH_REDIS_REST_URL: "u1", UPSTASH_REDIS_REST_TOKEN: "t1" })).toEqual({ url: "u1", token: "t1" });
    expect(redisEnv({ KV_REST_API_URL: "u2", KV_REST_API_TOKEN: "t2" })).toEqual({ url: "u2", token: "t2" });
    expect(redisEnv({ KV_REST_API_URL: "u2" })).toBeNull();
    expect(redisEnv({ UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "" })).toBeNull();
  });
});

describe("prefixedKv", () => {
  test("põe o prefixo em toda chave e não enxerga as de fora", async () => {
    const base = memoryKv();
    await base.set("snap:ana", "de-outro-projeto");
    const s = prefixedKv(base, "devdeck:");
    expect(await s.get("snap:ana")).toBeNull();
    await s.set("snap:ana", "nosso", 60);
    expect(await base.get("devdeck:snap:ana")).toBe("nosso");
    expect(await base.get("snap:ana")).toBe("de-outro-projeto");
    expect(await s.setnx("lock:x", "1", 30)).toBe(true);
    expect(await base.get("devdeck:lock:x")).toBe("1");
    await s.del("lock:x");
    expect(await s.incr("q", 60)).toBe(1);
    await s.lpush("l", "a", 5);
    expect(await s.lrange("l", 5)).toEqual(["a"]);
    await s.hincrby("h", "v", 2);
    expect(await s.hgetall("h")).toEqual({ v: "2" });
    expect(await base.hgetall("devdeck:h")).toEqual({ v: "2" });
  });

  test("redisEnv lê o prefixo opcional", () => {
    expect(redisEnv({ KV_REST_API_URL: "u", KV_REST_API_TOKEN: "t", REDIS_PREFIX: "devdeck:" })).toEqual({ url: "u", token: "t", prefix: "devdeck:" });
  });
});

export interface Kv {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  setnx(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  del(key: string): Promise<void>;
  delIf(key: string, value: string): Promise<void>;
  lpush(key: string, value: string, keep: number): Promise<void>;
  lrange(key: string, count: number): Promise<string[]>;
  hincrby(key: string, field: string, by: number): Promise<number>;
  hgetall(key: string): Promise<Record<string, string>>;
  incr(key: string, ttlSeconds: number): Promise<number>;
}

export function memoryKv(now: () => number = Date.now): Kv {
  const strings = new Map<string, { v: string; exp: number }>();
  const lists = new Map<string, string[]>();
  const hashes = new Map<string, Map<string, string>>();
  const alive = (key: string) => {
    const e = strings.get(key);
    if (e && e.exp && e.exp <= now()) strings.delete(key);
    return strings.get(key);
  };
  return {
    async get(key) {
      return alive(key)?.v ?? null;
    },
    async set(key, value, ttl) {
      strings.set(key, { v: value, exp: ttl ? now() + ttl * 1000 : 0 });
    },
    async setnx(key, value, ttl) {
      if (alive(key)) return false;
      strings.set(key, { v: value, exp: now() + ttl * 1000 });
      return true;
    },
    async del(key) {
      strings.delete(key);
    },
    async delIf(key, value) {
      if (alive(key) && strings.get(key)!.v === value) strings.delete(key);
    },
    async lpush(key, value, keep) {
      const l = [value, ...(lists.get(key) ?? [])].slice(0, keep);
      lists.set(key, l);
    },
    async lrange(key, count) {
      return (lists.get(key) ?? []).slice(0, count);
    },
    async hincrby(key, field, by) {
      const h = hashes.get(key) ?? new Map();
      const v = Number(h.get(field) ?? 0) + by;
      h.set(field, String(v));
      hashes.set(key, h);
      return v;
    },
    async hgetall(key) {
      return Object.fromEntries(hashes.get(key) ?? []);
    },
    async incr(key, ttl) {
      const cur = alive(key);
      const v = Number(cur?.v ?? 0) + 1;
      strings.set(key, { v: String(v), exp: cur?.exp || now() + ttl * 1000 });
      return v;
    },
  };
}

type Fetch = typeof fetch;

export function upstashKv(url: string, token: string, fetcher: Fetch = fetch): Kv {
  const base = url.replace(/\/$/, "");
  async function pipeline(cmds: (string | number)[][]): Promise<unknown[]> {
    const res = await fetcher(`${base}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds.map((c) => c.map(String))),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash respondeu ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const err = out.find((r) => r.error);
    if (err) throw new Error(`Upstash: ${err.error}`);
    return out.map((r) => r.result);
  }
  return {
    async get(key) {
      const [v] = await pipeline([["GET", key]]);
      return (v as string | null) ?? null;
    },
    async set(key, value, ttl) {
      await pipeline([ttl ? ["SET", key, value, "EX", ttl] : ["SET", key, value]]);
    },
    async setnx(key, value, ttl) {
      const [v] = await pipeline([["SET", key, value, "NX", "EX", ttl]]);
      return v === "OK";
    },
    async del(key) {
      await pipeline([["DEL", key]]);
    },
    async delIf(key, value) {
      await pipeline([["EVAL", 'if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) end return 0', 1, key, value]]);
    },
    async lpush(key, value, keep) {
      await pipeline([["LPUSH", key, value], ["LTRIM", key, 0, keep - 1]]);
    },
    async lrange(key, count) {
      const [v] = await pipeline([["LRANGE", key, 0, count - 1]]);
      return (v as string[]) ?? [];
    },
    async hincrby(key, field, by) {
      const [v] = await pipeline([["HINCRBY", key, field, by]]);
      return Number(v);
    },
    async hgetall(key) {
      const [v] = await pipeline([["HGETALL", key]]);
      const flat = (v as string[]) ?? [];
      const o: Record<string, string> = {};
      for (let i = 0; i < flat.length; i += 2) o[flat[i]] = flat[i + 1];
      return o;
    },
    async incr(key, ttl) {
      const [v] = await pipeline([["INCR", key], ["EXPIRE", key, ttl, "NX"]]);
      return Number(v);
    },
  };
}

let shared: Kv | null = null;

type Env = Record<string, string | undefined>;

export function redisEnv(env: Env): { url: string; token: string; prefix?: string } | null {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return env.REDIS_PREFIX ? { url, token, prefix: env.REDIS_PREFIX } : { url, token };
}

export function prefixedKv(inner: Kv, prefix: string): Kv {
  const k = (key: string) => prefix + key;
  return {
    get: (key) => inner.get(k(key)),
    set: (key, value, ttl) => inner.set(k(key), value, ttl),
    setnx: (key, value, ttl) => inner.setnx(k(key), value, ttl),
    del: (key) => inner.del(k(key)),
    delIf: (key, value) => inner.delIf(k(key), value),
    lpush: (key, value, keep) => inner.lpush(k(key), value, keep),
    lrange: (key, count) => inner.lrange(k(key), count),
    hincrby: (key, field, by) => inner.hincrby(k(key), field, by),
    hgetall: (key) => inner.hgetall(k(key)),
    incr: (key, ttl) => inner.incr(k(key), ttl),
  };
}

export function kv(): Kv {
  if (shared) return shared;
  const r = redisEnv(process.env);
  shared = !r ? memoryKv() : r.prefix ? prefixedKv(upstashKv(r.url, r.token), r.prefix) : upstashKv(r.url, r.token);
  return shared;
}

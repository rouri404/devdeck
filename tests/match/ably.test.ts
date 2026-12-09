import { describe, expect, test, vi } from "vitest";
import { ablyChannel, ablyNotifier, ablyToken } from "@/lib/match/ably";

const KEY = "app1.key1:segredo";
const basic = "Basic " + Buffer.from(KEY).toString("base64");

describe("ably", () => {
  test("aviso publica a versão no canal da partida", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 201 }));
    await ablyNotifier(KEY, f as unknown as typeof fetch).changed("abc123", 7);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://rest.ably.io/channels/devdeck%3Amatch%3Aabc123/messages");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe(basic);
    expect(JSON.parse(String(init.body))).toEqual({ name: "changed", data: { version: 7 } });
    expect((init.headers as Record<string, string>)["X-Ably-ClientId"]).toBe(Buffer.from("devdeck").toString("base64"));
    expect(ablyChannel("abc123")).toBe("devdeck:match:abc123");
  });

  test("aviso com rede caída não lança", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(ablyNotifier(KEY, (async () => { throw new Error("rede"); }) as unknown as typeof fetch).changed("x", 1)).resolves.toBeUndefined();
    await expect(ablyNotifier(KEY, (async () => new Response("", { status: 500 })) as unknown as typeof fetch).changed("x", 1)).resolves.toBeUndefined();
    err.mockRestore();
  });

  test("token do jogador lê a partida e publica só efeitos", async () => {
    const f = vi.fn(async () => Response.json({ token: "tok", expires: 123 }));
    expect(await ablyToken(KEY, "ana", "abc123", f as unknown as typeof fetch)).toEqual({ token: "tok", expires: 123 });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://rest.ably.io/keys/app1.key1/requestToken");
    expect((init.headers as Record<string, string>).Authorization).toBe(basic);
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({ keyName: "app1.key1", clientId: "ana", ttl: 3_600_000 });
    expect(JSON.parse(body.capability)).toEqual({ "devdeck:match:abc123": ["subscribe"], "devdeck:match:abc123:fx": ["publish", "subscribe"] });
  });
});

test("só aceita chave no formato app.chave:segredo", async () => {
  const { ablyKey } = await import("@/lib/match/deps");
  const old = process.env.ABLY_API_KEY;
  process.env.ABLY_API_KEY = "eyJhbGciOi.eyJzdWIiOiIx.c2lnbmF0dXJl";
  expect(ablyKey()).toBeNull();
  process.env.ABLY_API_KEY = " app1.key1:segredo ";
  expect(ablyKey()).toBe("app1.key1:segredo");
  process.env.ABLY_API_KEY = old;
});

import { describe, expect, test } from "vitest";
import { originOf } from "@/lib/http/origin";

const req = (url: string, headers: Record<string, string> = {}) => ({ url, headers: new Headers(headers) });

describe("originOf", () => {
  test("usa o Host do pedido em vez do endereço em que o servidor escuta", () => {
    expect(originOf(req("http://0.0.0.0:3000/u?login=x", { host: "localhost:3000" }), {})).toBe("http://localhost:3000");
  });

  test("respeita o proxy na frente do app", () => {
    expect(originOf(req("http://0.0.0.0:3000/", { host: "interno", "x-forwarded-host": "devdeck.app", "x-forwarded-proto": "https" }), {})).toBe("https://devdeck.app");
  });

  test("APP_URL vence tudo", () => {
    expect(originOf(req("http://0.0.0.0:3000/", { host: "localhost:3000" }), { APP_URL: "https://devdeck.app/" })).toBe("https://devdeck.app");
  });

  test("Host inválido cai na URL do pedido", () => {
    expect(originOf(req("http://localhost:3000/", { host: "evil.com/@x" }), {})).toBe("http://localhost:3000");
  });
});

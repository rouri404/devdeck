import { describe, expect, test } from "vitest";
import { pgUrl } from "@/lib/store/db";

describe("pgUrl", () => {
  test("troca os modos de SSL ambíguos por verify-full, que já é o comportamento atual", () => {
    expect(pgUrl("postgres://u:p@h/db?sslmode=require")).toBe("postgres://u:p@h/db?sslmode=verify-full");
    expect(pgUrl("postgres://u:p@h/db?channel_binding=require&sslmode=require")).toBe("postgres://u:p@h/db?channel_binding=require&sslmode=verify-full");
    expect(pgUrl("postgres://u:p@h/db?sslmode=prefer")).toBe("postgres://u:p@h/db?sslmode=verify-full");
  });

  test("deixa como está sem SSL ou com modo explícito", () => {
    expect(pgUrl("postgres://devdeck:devdeck@postgres:5432/devdeck")).toBe("postgres://devdeck:devdeck@postgres:5432/devdeck");
    expect(pgUrl("postgres://u:p@h/db?sslmode=disable")).toBe("postgres://u:p@h/db?sslmode=disable");
    expect(pgUrl("postgres://u:p@h/db?sslmode=require&uselibpqcompat=true")).toBe("postgres://u:p@h/db?sslmode=require&uselibpqcompat=true");
  });
});

import { expect, test } from "vitest";
import { RULES_VERSION } from "@/lib/rules/version";

test("a versão das regras é rules@2026.1", () => {
  expect(RULES_VERSION).toBe("rules@2026.1");
});

import { describe, expect, it } from "vitest";
import { memoryPrefsRepo } from "@/lib/prefs/repo";

describe("preferência de histórico", () => {
  it("começa visível, esconde e volta, sem diferenciar maiúsculas", async () => {
    const r = memoryPrefsRepo();
    expect(await r.historyHidden("Ana")).toBe(false);
    await r.setHistoryHidden("Ana", true);
    expect(await r.historyHidden("ana")).toBe(true);
    await r.setHistoryHidden("ANA", false);
    expect(await r.historyHidden("ana")).toBe(false);
  });
});

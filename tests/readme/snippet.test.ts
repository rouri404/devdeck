import { describe, expect, test } from "vitest";
import { readmeSnippet } from "@/lib/readme/snippet";

const base = { login: "exemplo-dev", origin: "https://devdeck.example", card: { rarity: "rara", type: "metal", ovr: 61 } } as const;

describe("readmeSnippet", () => {
  test("modo direto: SVG com texto alternativo e link para a carta", () => {
    const s = readmeSnippet({ ...base, mode: "direct", theme: "dark", lang: "pt" });
    expect(s.markdown).toBe(
      "[![Carta devdeck de @exemplo-dev: rara, tipo metal, OVR 61](https://devdeck.example/card/exemplo-dev.svg)](https://devdeck.example/u/exemplo-dev)",
    );
    expect(s.workflow).toBeNull();
  });

  test("tema e idioma entram na query, e o texto alternativo segue o idioma", () => {
    const s = readmeSnippet({ ...base, mode: "direct", theme: "light", lang: "en" });
    expect(s.markdown).toContain("/card/exemplo-dev.svg?theme=light&lang=en");
    expect(s.markdown).toContain("devdeck card for @exemplo-dev: rare, metal type, OVR 61");
  });

  test("modo Action: README aponta para o PNG no repositório e o workflow baixa e só commita se mudou", () => {
    const s = readmeSnippet({ ...base, mode: "action", theme: "dark", lang: "pt" });
    expect(s.markdown).toContain("](./.github/devdeck/card.png)");
    expect(s.workflow).toContain('cron: "17 6 * * *"');
    expect(s.workflow).toContain("workflow_dispatch:");
    expect(s.workflow).toContain("contents: write");
    expect(s.workflow).toContain('curl -fsSL --retry 3 --retry-delay 15 -o .github/devdeck/card.png \\\n            "https://devdeck.example/card/exemplo-dev.png"');
    expect(s.workflow).toContain("git diff --cached --quiet && exit 0\n          git commit");
  });

  test("nenhuma linha do workflow passa de 80 caracteres com um login comum", () => {
    const s = readmeSnippet({ ...base, mode: "action", theme: "light", lang: "en" });
    expect(Math.max(...s.workflow!.split("\n").map((l) => l.length))).toBeLessThanOrEqual(80);
  });

  test("sem a carta carregada, o texto alternativo fica só com o login", () => {
    const s = readmeSnippet({ ...base, card: null, mode: "direct", theme: "dark", lang: "pt" });
    expect(s.markdown).toContain("[![Carta devdeck de @exemplo-dev](");
  });
});

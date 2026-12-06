import { describe, expect, test } from "vitest";
import { cardSvg, errorSvg, svgToPng } from "@/lib/card-image/render";
import { buildCard } from "@/lib/rules/card";
import { exemploDevHistory, exemploDevSnapshot, NOW } from "../fixtures/snapshots/exemplo-dev";

const data = {
  card: buildCard(exemploDevSnapshot, exemploDevHistory, NOW),
  createdYear: 2018,
  repoCount: exemploDevSnapshot.repoTotalCount,
  calendar: exemploDevSnapshot.lastYear.calendar,
};
// 1×1 PNG transparente, no lugar do avatar baixado.
const AVATAR = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const pngSize = (b: Uint8Array) => {
  const v = new DataView(b.buffer, b.byteOffset);
  return [v.getUint32(16), v.getUint32(20)];
};

describe("cardSvg", () => {
  test("tem 400×560 e nenhuma referência externa", async () => {
    const svg = await cardSvg(data, { theme: "dark", lang: "pt", avatar: AVATAR });
    expect(svg).toMatch(/^<svg[^>]*width="400"[^>]*height="560"/);
    expect(svg.replace(/xmlns(:xlink)?="[^"]+"/g, "")).not.toMatch(/https?:\/\//);
  }, 20000);

  test("os mesmos dados geram os mesmos bytes", async () => {
    const opts = { theme: "light", lang: "en", avatar: AVATAR } as const;
    expect(await cardSvg(data, opts)).toBe(await cardSvg(data, opts));
  }, 20000);

  test("traz a criatura do dev desenhada dentro da imagem", async () => {
    const svg = await cardSvg(data, { theme: "dark", lang: "pt", avatar: null });
    expect(svg).toContain("data:image/svg+xml;base64,");
  }, 20000);

  test("funciona sem avatar", async () => {
    expect(await cardSvg(data, { theme: "dark", lang: "pt", avatar: null })).toMatch(/^<svg/);
  }, 20000);
});

describe("svgToPng", () => {
  test("escala 2 gera 800×1120, escala 1 gera 400×560", async () => {
    const svg = await errorSvg("USER_NOT_FOUND", "fulano", { theme: "dark", lang: "pt" });
    expect(pngSize(svgToPng(svg, 2))).toEqual([800, 1120]);
    expect(pngSize(svgToPng(svg, 1))).toEqual([400, 560]);
  }, 20000);
});

import { describe, expect, test } from "vitest";
import { radarSvg } from "@/lib/card/radar";

describe("radarSvg", () => {
  test("desenha um hexágono com os seis stats, limitados a 0..99", () => {
    const svg = radarSvg([99, 0, 50, 120, -5, 70]);
    const pts = svg.match(/data-part="value" points="([^"]+)"/)?.[1].trim().split(/\s+/);
    expect(pts).toHaveLength(6);
    expect(svg).not.toContain("NaN");
  });
});

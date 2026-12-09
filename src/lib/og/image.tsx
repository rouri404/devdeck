import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { avatarDataUri } from "@/lib/card-image/avatar";
import path from "node:path";
import { cardSvg, loadFonts, svgToPng } from "@/lib/card-image/render";
import type { CardResult } from "@/lib/card/data";
import type { Share } from "./text";

export const OG_W = 1200;
export const OG_H = 630;

const INK = "#0f0f11";
const TEXT = "#f0eee8";
const MUTED = "#9d988f";

export type Slot = { kind: "card"; png: string } | { kind: "back"; label: string; open?: boolean };

export async function cardPng(r: CardResult): Promise<Slot | null> {
  if (!r.ok) return null;
  const svg = await cardSvg(
    { card: r.card, createdYear: new Date(r.snapshot.createdAt).getUTCFullYear(), repoCount: r.snapshot.repoTotalCount, calendar: r.snapshot.lastYear.calendar },
    { theme: "dark", lang: "pt", avatar: r.card.avatarUrl ? await avatarDataUri(r.card.avatarUrl) : null },
  );
  return { kind: "card", png: `data:image/png;base64,${Buffer.from(svgToPng(svg, 2)).toString("base64")}` };
}

const CW = 296;
const CH = 414;

const MARK =
  "M10 11H15Q18 11 18 8V6A4 4 0 0 1 26 6V26A4 4 0 0 1 22 30H10A4 4 0 0 1 6 26V15A4 4 0 0 1 10 11ZM10.5 17.5H13.5A1.5 1.5 0 0 1 15 19V22A1.5 1.5 0 0 1 13.5 23.5H10.5A1.5 1.5 0 0 1 9 22V19A1.5 1.5 0 0 1 10.5 17.5Z";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// O verso é o mesmo do site (.card-back): papel, pontos a cada 10 px, borda lisa, marca no centro e o @ numa etiqueta.
function backPng(label: string, w: number, h: number): string {
  const chipW = Math.min(196, label.length * 8.2 + 28);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 232 324" width="${w * 2}" height="${h * 2}">
  <defs>
    <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.1" fill="#16140f" fill-opacity="0.2"/></pattern>
    <clipPath id="r"><rect width="232" height="324" rx="18"/></clipPath>
  </defs>
  <g clip-path="url(#r)">
    <rect width="232" height="324" fill="#efe5cf"/>
    <rect x="8" y="8" width="216" height="308" fill="url(#dots)"/>
    <rect x="80" y="126" width="72" height="72" rx="24" fill="#efe5cf"/>
    <g transform="translate(98 144) scale(1.125)"><path d="${MARK}" fill="#16140f" fill-opacity="0.82" fill-rule="evenodd"/></g>
    <rect x="${116 - chipW / 2}" y="274" width="${chipW}" height="28" rx="6" fill="#fffaf0" fill-opacity="0.55" stroke="#16140f" stroke-opacity="0.3" stroke-width="1"/>
    <text x="116" y="292" text-anchor="middle" font-family="JetBrains Mono" font-weight="500" font-size="13" fill="#16140f">${esc(label)}</text>
  </g>
</svg>`;
  const png = new Resvg(svg, {
    font: { loadSystemFonts: false, fontFiles: [path.join(process.cwd(), "src/lib/card-image/fonts/jetbrains-mono-500.ttf")], defaultFontFamily: "JetBrains Mono" },
  })
    .render()
    .asPng();
  return `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
}

function slot(s: Slot, i: number, n: number) {
  const tilt = n === 1 ? -4 : i === 0 ? -7 : 6;
  const [w, h] = n === 1 ? [CW, CH] : [CW - 28, CH - 39];
  const style = { width: w, height: h, borderRadius: 20, transform: `rotate(${tilt}deg)`, marginLeft: i === 0 ? 0 : -36, boxShadow: "0 30px 60px rgba(0,0,0,0.55)" };
  // eslint-disable-next-line @next/next/no-img-element -- satori, não o navegador
  return <img key={i} alt="" src={s.kind === "card" ? s.png : backPng(s.label, w, h)} width={w} height={h} style={style} />;
}
export async function shareImage(share: Share, slots: Slot[]): Promise<Uint8Array> {
  const svg = await satori(
    <div style={{ width: OG_W, height: OG_H, display: "flex", backgroundColor: INK, padding: "64px 72px", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", width: 480, paddingRight: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: "Pilcrow", fontWeight: 500, fontSize: 32, color: TEXT }}>
          <svg width="44" height="44" viewBox="0 0 32 32">
            <path d={MARK} fill={TEXT} fillRule="evenodd" />
          </svg>
          devdeck
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Pilcrow", fontWeight: 500, fontSize: share.title.length > 22 ? 54 : 66, lineHeight: 1.08, color: TEXT }}>{share.title}</div>
          <div style={{ display: "flex", marginTop: 24, fontFamily: "Pilcrow", fontWeight: 400, fontSize: 30, lineHeight: 1.3, color: MUTED }}>{share.sub}</div>
        </div>
        <div style={{ display: "flex", fontFamily: "Mono", fontSize: 24, color: MUTED }}>devdeck.cotoo.dev</div>
      </div>
      <div style={{ display: "flex", flex: 1, justifyContent: "center", alignItems: "center" }}>
        {slots.map((s, i) => slot(s, i, slots.length))}
      </div>
    </div>,
    { width: OG_W, height: OG_H, fonts: loadFonts() },
  );
  return new Resvg(svg, { fitTo: { mode: "original" }, font: { loadSystemFonts: false } }).render().asPng();
}

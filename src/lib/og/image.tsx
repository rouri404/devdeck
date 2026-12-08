import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { avatarDataUri } from "@/lib/card-image/avatar";
import { cardSvg, loadFonts, svgToPng } from "@/lib/card-image/render";
import type { CardResult } from "@/lib/card/data";
import type { Share } from "./text";

export const OG_W = 1200;
export const OG_H = 630;

const INK = "#0f0f11";
const TEXT = "#f0eee8";
const MUTED = "#9d988f";
const PAPER = "#efe5cf";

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

function slot(s: Slot, i: number, n: number) {
  const tilt = n === 1 ? -4 : i === 0 ? -7 : 6;
  const style = { width: CW, height: CH, borderRadius: 20, transform: `rotate(${tilt}deg)`, marginLeft: i === 0 ? 0 : -48, boxShadow: "0 30px 60px rgba(0,0,0,0.55)" };
  // eslint-disable-next-line @next/next/no-img-element -- satori, não o navegador
  if (s.kind === "card") return <img key={i} alt="" src={s.png} width={CW} height={CH} style={style} />;
  return (
    <div
      key={i}
      style={{
        ...style,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: 28,
        backgroundColor: PAPER,
        border: "10px solid #e6dbc2",
      }}
    >
      <div style={{ display: "flex" }} />
      <div style={{ display: "flex", fontFamily: "Pilcrow", fontWeight: 500, fontSize: 110, color: "rgba(22,20,15,0.78)" }}>{s.open ? "?" : "d"}</div>
      <div style={{ display: "flex", fontFamily: "Mono", fontSize: 24, color: "rgba(22,20,15,0.7)" }}>{s.label}</div>
    </div>
  );
}

export async function shareImage(share: Share, slots: Slot[]): Promise<Uint8Array> {
  const svg = await satori(
    <div style={{ width: OG_W, height: OG_H, display: "flex", backgroundColor: INK, padding: "64px 72px", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", width: 540, paddingRight: 24 }}>
        <div style={{ display: "flex", fontFamily: "Pilcrow", fontWeight: 500, fontSize: 32, color: TEXT }}>devdeck</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Pilcrow", fontWeight: 500, fontSize: share.title.length > 22 ? 54 : 66, lineHeight: 1.08, color: TEXT }}>{share.title}</div>
          <div style={{ display: "flex", marginTop: 24, fontFamily: "Pilcrow", fontWeight: 400, fontSize: 30, lineHeight: 1.3, color: MUTED }}>{share.sub}</div>
        </div>
        <div style={{ display: "flex", fontFamily: "Mono", fontSize: 24, color: MUTED }}>devdeck.cotoo.dev</div>
      </div>
      <div style={{ display: "flex", flex: 1, justifyContent: "center", alignItems: "center", paddingLeft: 24 }}>
        {slots.map((s, i) => slot(s, i, slots.length))}
      </div>
    </div>,
    { width: OG_W, height: OG_H, fonts: loadFonts() },
  );
  return new Resvg(svg, { fitTo: { mode: "original" }, font: { loadSystemFonts: false } }).render().asPng();
}

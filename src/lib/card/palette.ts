import type { ElementType } from "@/lib/types";

export const TYPE_COLOR: Record<ElementType, string> = {
  metal: "#c8662e",
  corporativo: "#4c51bf",
  mobile: "#0f9f8c",
  web: "#2b7de9",
  script: "#4f9d2d",
  dados: "#8a4fd8",
  lambda: "#d03f8f",
  neutro: "#8f8579",
};

function rgb(hex: string): [number, number, number] {
  const h = hex.length === 4 ? hex.slice(1).split("").map((c) => c + c).join("") : hex.slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

export function mixHex(a: string, b: string, t: number) {
  const x = rgb(a), y = rgb(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

export const EMBLEM: Record<ElementType, string> = {
  metal: "<path d='M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z'/><circle cx='12' cy='12' r='3'/>",
  corporativo: "<rect x='3' y='8' width='18' height='12' rx='2'/><path d='M9 8V5h6v3M3 13h18'/>",
  mobile: "<rect x='7' y='3' width='10' height='18' rx='2.5'/><path d='M11 17h2'/>",
  web: "<circle cx='12' cy='12' r='9'/><path d='M3 12h18M12 3c3.5 3.5 3.5 14.5 0 18M12 3c-3.5 3.5-3.5 14.5 0 18'/>",
  script: "<path d='M5 7l5 5-5 5M12 17h7'/>",
  dados: "<path d='M5 20v-7M10 20V5M15 20v-9M20 20V9'/>",
  lambda: "<path d='M7 4h3l8 16M12.5 11L6 20'/>",
  neutro: "<circle cx='12' cy='12' r='4'/>",
};

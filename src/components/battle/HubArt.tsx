"use client";

import { useEffect, useRef } from "react";
import { CardBack } from "@/components/duel/Seats";
import { GlyphField, type FieldHandle } from "./GlyphField";

export function HubArt() {
  const field = useRef<FieldHandle>(null);
  const mid = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t = setTimeout(() => field.current?.pulseFrom(mid.current, 1), 700);
    return () => clearTimeout(t);
  }, []);
  return (
    <figure className="hub-art" aria-hidden="true">
      <GlyphField ref={field} seed="batalhas" />
      <CardBack />
      <span className="hub-art-mid" ref={mid} />
      <CardBack />
    </figure>
  );
}

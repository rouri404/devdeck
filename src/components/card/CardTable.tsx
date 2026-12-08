"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { TableField, type TableFieldHandle, type Wave } from "@/components/home/TableField";
import { arriving } from "./arrival";

type Ripple = Omit<Wave, "x" | "y" | "power">;

interface Stage {
  card: RefObject<HTMLDivElement | null>;
  ripple: (power: number, opts?: Ripple) => void;
}

const StageCtx = createContext<Stage | null>(null);

export const useStage = () => useContext(StageCtx);

export function CardTable({ lead, table }: { lead: ReactNode; table: ReactNode }) {
  const field = useRef<TableFieldHandle>(null);
  const leadRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [arrive] = useState(() => !!arriving());
  const stage = useMemo<Stage>(() => ({ card, ripple: (power, opts) => field.current?.waveFrom(card.current, power, opts) }), []);

  useEffect(() => {
    const els = [leadRef.current, tableRef.current].filter((el): el is HTMLDivElement => !!el);
    const seen = new Map<Element, boolean>();
    const sync = () => els.forEach((el) => el.toggleAttribute("data-still", !seen.get(el) || document.hidden));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting));
      sync();
    });
    els.forEach((el) => io.observe(el));
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <StageCtx value={stage}>
      <TableField ref={field} seed="devdeck" focus={tableRef} clear={leadRef} />
      <div className={`u-body wrap${arrive ? " is-arriving" : ""}`}>
        <div className="u-lead" ref={leadRef}>
          {lead}
        </div>
        <div className="u-table" ref={tableRef}>
          {table}
        </div>
      </div>
    </StageCtx>
  );
}

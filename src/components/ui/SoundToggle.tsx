"use client";

import { useEffect, useSyncExternalStore } from "react";
import { sound } from "@/lib/sfx";
import { Icon } from "./Sprite";

export function SoundToggle() {
  const on = useSyncExternalStore(sound.subscribe, sound.enabled, () => true);
  const label = on ? "Som ligado" : "Som desligado";

  useEffect(() => {
    const tap = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("button, a[href], summary");
      if (!el || el.closest("[data-sfx]") || el.matches(":disabled, [aria-disabled='true']")) return;
      sound.play("tap");
    };
    document.addEventListener("click", tap, true);
    return () => document.removeEventListener("click", tap, true);
  }, []);

  return (
    <button className="nav-sound" type="button" data-sfx aria-label={label} title={label} onClick={() => sound.setEnabled(!on)}>
      <Icon name={on ? "sound" : "mute"} />
    </button>
  );
}

"use client";

import { useEffect } from "react";

const KEY = "devdeck:visto";

export function Visit() {
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
      localStorage.setItem(KEY, "1");
    } catch {
      return;
    }
    fetch("/api/v1/visit", { method: "POST", keepalive: true }).catch(() => {});
  }, []);
  return null;
}

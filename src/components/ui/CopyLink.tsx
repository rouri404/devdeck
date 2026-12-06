"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Sprite";

export function CopyLink({ label = "Compartilhar" }: { label?: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <button
      className="btn btn-quiet"
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          setCopied("Link copiado");
        } catch {
          setCopied("Copie o endereço da barra");
        }
        setTimeout(() => setCopied(null), 2000);
      }}
    >
      <Icon name={copied === "Link copiado" ? "check" : "copy"} />
      <span>{copied ?? label}</span>
    </button>
  );
}

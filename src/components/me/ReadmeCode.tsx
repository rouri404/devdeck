"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Sprite";
import { readmeSnippet } from "@/lib/readme/snippet";

const noop = () => () => {};

export function ReadmeCode({ login, card }: { login: string; card: { rarity: string; type: string; ovr: number } }) {
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  const [copied, setCopied] = useState<string | null>(null);
  const { markdown } = readmeSnippet({ login, origin, mode: "direct", theme: "dark", lang: "pt", card });

  return (
    <div className="me-readme">
      <pre className="me-code" tabIndex={0} aria-label="Código para o README">
        {origin ? markdown : " "}
      </pre>
      <div className="me-readme-acts">
        <button
          className="btn btn-quiet"
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(markdown);
              setCopied("Copiado");
            } catch {
              setCopied("Selecione e copie");
            }
            setTimeout(() => setCopied(null), 2000);
          }}
        >
          <Icon name={copied === "Copiado" ? "check" : "copy"} />
          <span aria-live="polite">{copied ?? "Copiar"}</span>
        </button>
        <Link className="me-link" href={`/readme?login=${login}`}>
          Outras opções
        </Link>
      </div>
    </div>
  );
}

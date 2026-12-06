"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Sprite";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { useShell } from "./ShellFrame";

const noop = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

export function DevSearch({ suggestions }: { suggestions: string[] }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const { collapsed, expand } = useShell();
  const [q, setQ] = useState("");
  const [error, setError] = useState(false);
  const mac = useSyncExternalStore(noop, isMac, () => true);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        expand();
        requestAnimationFrame(() => ref.current?.select());
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [expand]);

  return (
    <form
      role="search"
      className="side-search"
      onSubmit={(e) => {
        e.preventDefault();
        const login = normalizeLogin(q);
        if (!isValidLogin(login)) return setError(true);
        setQ("");
        router.push(`/u/${login}`);
      }}
      onClick={() => {
        if (collapsed) {
          expand();
          requestAnimationFrame(() => ref.current?.focus());
        }
      }}
    >
      <label className="sr-only" htmlFor="dev-search">
        Buscar dev pelo login do GitHub
      </label>
      <Icon name="search" />
      <input
        id="dev-search"
        ref={ref}
        list="dev-search-list"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setError(false);
        }}
        placeholder="Buscar dev"
        autoComplete="off"
        spellCheck={false}
        autoCapitalize="none"
        aria-invalid={error || undefined}
        aria-describedby={error ? "dev-search-err" : undefined}
      />
      <span className="keys" aria-hidden="true">
        <kbd>{mac ? "⌘" : "Ctrl"}</kbd>
        <kbd>K</kbd>
      </span>
      <datalist id="dev-search-list">
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      {error && (
        <p className="side-search-err" id="dev-search-err" role="alert">
          Login do GitHub inválido
        </p>
      )}
    </form>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { Icon } from "@/components/ui/Sprite";

export function ChallengeForm({ login, label = "Desafiar outro dev" }: { login: string; label?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <form
      className="challenge"
      onSubmit={(e) => {
        e.preventDefault();
        const v = normalizeLogin(String(new FormData(e.currentTarget).get("rival") ?? ""));
        if (!isValidLogin(v)) return setError("Esse não parece um usuário do GitHub");
        setError(null);
        setPending(true);
        router.push(`/batalha/${login}/${v}`);
      }}
    >
      <label className="challenge-label" htmlFor="rival">
        {label}
      </label>
      <div className="gen">
        <div className="gen-field">
          <Icon name="swords" />
          <input id="rival" name="rival" type="text" spellCheck={false} autoCapitalize="none" placeholder="login do oponente" aria-invalid={error ? true : undefined} aria-describedby="rival-help" />
        </div>
        <button className="btn btn-light" type="submit" aria-busy={pending || undefined}>
          {pending ? "Abrindo a arena" : "Batalhar"}
        </button>
      </div>
      <p className={`gen-help${error ? " is-error" : ""}`} id="rival-help" aria-live="polite">
        {error ?? "Seis rodadas, uma por stat. Sem sorteio: inverter os dois inverte o resultado"}
      </p>
    </form>
  );
}

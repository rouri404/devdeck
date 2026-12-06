"use client";

import { useActionState } from "react";
import { toggleDeck, type DeckState } from "@/app/me/actions";
import { Icon } from "@/components/ui/Sprite";

export function DeckButton({ login, inDeck }: { login: string; inDeck: boolean }) {
  const [state, action, pending] = useActionState<DeckState, FormData>(toggleDeck, { inDeck, error: null });
  return (
    <form action={action} className="deck-form">
      <input type="hidden" name="login" value={login} />
      <button className="btn btn-quiet" type="submit" aria-pressed={state.inDeck} aria-busy={pending || undefined}>
        <Icon name={state.inDeck ? "check" : "card"} />
        {state.inDeck ? "No seu deck" : "Guardar no deck"}
      </button>
      {state.error && (
        <p className="deck-err" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}

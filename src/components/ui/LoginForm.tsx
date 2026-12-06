"use client";

import { useActionState } from "react";
import { goToCard, type GoToCardState } from "@/app/actions";
import { Icon } from "@/components/ui/Sprite";

export function LoginForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const [state, action, pending] = useActionState<GoToCardState, FormData>(goToCard, { error: null, value: "" });
  return (
    <>
      <form className="gen" action={action} autoComplete="off" noValidate>
        <label className="sr-only" htmlFor="login">
          Usuário do GitHub
        </label>
        <div className="gen-field">
          <Icon name="at" />
          <span className="gen-prefix" aria-hidden="true">
            github.com/
          </span>
          <input
            id="login"
            name="login"
            type="text"
            spellCheck={false}
            autoCapitalize="none"
            placeholder="seu-usuario"
            defaultValue={state.value}
            aria-invalid={state.error ? true : undefined}
            aria-describedby="gen-help"
            autoFocus={autoFocus}
            required
          />
        </div>
        <button className="btn btn-light" type="submit" aria-busy={pending || undefined}>
          {pending ? "Gerando" : "Gerar minha carta"}
        </button>
      </form>
      <p className={`gen-help${state.error ? " is-error" : ""}`} id="gen-help" aria-live="polite">
        {state.error ?? "Só dados públicos do GitHub. Nada é guardado além do necessário para montar a carta"}
      </p>
    </>
  );
}

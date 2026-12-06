"use client";

import { useActionState, useEffect, useState } from "react";
import type { CardModel } from "@/lib/types";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { acceptDuelAction, createDuelAction, type DuelFormState } from "@/app/battle/actions";
import { HandPicker } from "./HandPicker";
import { Scout, topStats, type ScoutCard } from "./Scout";
import { Icon } from "@/components/ui/Sprite";

const START: DuelFormState = { error: null };
type Me = Pick<CardModel, "login" | "type" | "stats">;
type Look = { state: "idle" } | { state: "loading"; login: string } | { state: "ok"; card: ScoutCard } | { state: "error"; message: string };

function useRival(raw: string, me: string): Look {
  const login = normalizeLogin(raw);
  const wanted = !!login && isValidLogin(login) && login.toLowerCase() !== me.toLowerCase();
  const [result, setResult] = useState<{ login: string; look: Look } | null>(null);
  useEffect(() => {
    if (!wanted) return;
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`/api/v1/users/${encodeURIComponent(login)}`, { signal: ctl.signal });
        const body = await r.json();
        setResult({ login, look: r.ok ? { state: "ok", card: body } : { state: "error", message: body?.error?.message ?? `Não encontramos @${login}` } });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setResult({ login, look: { state: "error", message: "Não foi possível buscar a carta agora" } });
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [login, wanted]);
  if (login && !isValidLogin(login)) return { state: "error", message: `"${login}" não parece um usuário do GitHub` };
  if (!wanted) return { state: "idle" };
  return result?.login === login ? result.look : { state: "loading", login };
}

export function NewDuelForm({ me, rival = "", recent = [] }: { me: Me; rival?: string; recent?: string[] }) {
  const [state, action, pending] = useActionState(createDuelAction, START);
  const [mode, setMode] = useState<"desafio" | "treino">("desafio");
  const [opponent, setOpponent] = useState(rival);
  const look = useRival(opponent, me.login);
  const self = normalizeLogin(opponent).toLowerCase() === me.login.toLowerCase() && opponent !== "";

  return (
    <form className="duel-form" action={action}>
      <div className="df-row">
        <label className="df-label" htmlFor="opponent">
          Oponente
        </label>
        <div className="gen-field">
          <Icon name="at" />
          <input
            id="opponent"
            name="opponent"
            value={opponent}
            onChange={(e) => setOpponent(e.target.value)}
            required
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            placeholder="login do GitHub"
          />
        </div>
        {recent.length > 0 && (
          <p className="rivals-recent">
            <span>Rivais recentes</span>
            {recent.map((r) => (
              <button key={r} type="button" className="rival-chip" aria-pressed={normalizeLogin(opponent).toLowerCase() === r.toLowerCase()} onClick={() => setOpponent(r)}>
                @{r}
              </button>
            ))}
          </p>
        )}
      </div>
      <div className="scout-slot" aria-live="polite">
        {self && <p className="df-hint">Essa é a sua carta. Escolha outro dev</p>}
        {look.state === "loading" && (
          <p className="scout-loading">
            <span className="spin" aria-hidden="true" />
            Buscando a carta de @{look.login}
          </p>
        )}
        {look.state === "error" && <p className="df-error">{look.message}</p>}
        {look.state === "ok" && <Scout rival={look.card} mine={me} />}
      </div>
      <div className="df-row">
        <span className="df-label" id="mode-l">
          Modo
        </span>
        <div className="seg" role="radiogroup" aria-labelledby="mode-l">
          {(["desafio", "treino"] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>
              {m === "desafio" ? "Desafio" : "Treino"}
            </button>
          ))}
        </div>
        <input type="hidden" name="mode" value={mode} />
        <p className="df-hint">
          {mode === "desafio"
            ? "O oponente recebe o duelo e escolhe a mão sem ver a sua. Vale para o cartel"
            : "O oponente joga no automático com os três maiores stats. Resolve na hora e não conta no cartel"}
        </p>
      </div>
      <HandPicker stats={me.stats} threats={look.state === "ok" ? topStats(look.card) : []} />
      {state.error && (
        <p className="df-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn btn-light" type="submit" disabled={pending || self} aria-busy={pending || undefined}>
        <Icon name="swords" />
        {pending ? "Embaralhando as cartas" : mode === "desafio" ? "Enviar desafio" : "Treinar agora"}
      </button>
    </form>
  );
}

export function AnswerDuelForm({ id, me, rival }: { id: string; me: Me; rival: ScoutCard }) {
  const [state, action, pending] = useActionState(acceptDuelAction, START);
  return (
    <form className="duel-form" action={action}>
      <input type="hidden" name="id" value={id} />
      <Scout rival={rival} mine={me} />
      <HandPicker stats={me.stats} threats={topStats(rival)} />
      {state.error && (
        <p className="df-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn btn-light" type="submit" disabled={pending} aria-busy={pending || undefined}>
        <Icon name="swords" />
        {pending ? "Revelando as mãos" : "Aceitar o duelo"}
      </button>
    </form>
  );
}

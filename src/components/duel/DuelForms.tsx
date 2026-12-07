"use client";

import { useActionState, useEffect, useState } from "react";
import type { CardModel } from "@/lib/types";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { acceptDuelAction, createDuelAction, type DuelFormState } from "@/app/battle/actions";
import { MiniCard } from "@/components/card/MiniCard";
import { HandPicker } from "./HandPicker";
import { Scout, topStats } from "./Scout";
import { CardBack, FaceDown } from "./Seats";
import { Icon } from "@/components/ui/Sprite";

const START: DuelFormState = { error: null };
type Look = { state: "idle" } | { state: "loading"; login: string } | { state: "ok"; card: CardModel } | { state: "error"; message: string };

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
        if ((e as Error).name !== "AbortError") setResult({ login, look: { state: "error", message: "Carta indisponível" } });
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [login, wanted]);
  if (login && !isValidLogin(login)) return { state: "error", message: `"${login}": login inválido` };
  if (!wanted) return { state: "idle" };
  return result?.login === login ? result.look : { state: "loading", login };
}

export function NewDuelForm({ me, rival = "", recent = [] }: { me: CardModel; rival?: string; recent?: string[] }) {
  const [state, action, pending] = useActionState(createDuelAction, START);
  const [mode, setMode] = useState<"desafio" | "treino">("desafio");
  const [opponent, setOpponent] = useState(rival);
  const look = useRival(opponent, me.login);
  const self = normalizeLogin(opponent).toLowerCase() === me.login.toLowerCase() && opponent !== "";

  return (
    <form className="duel-form" action={action}>
      <div className="df-head">
        <h2 id="new-t">Novo duelo</h2>
        <div className="df-opp">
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
              <span>Recentes</span>
              {recent.map((r) => (
                <button key={r} type="button" className="rival-chip" aria-pressed={normalizeLogin(opponent).toLowerCase() === r.toLowerCase()} onClick={() => setOpponent(r)}>
                  @{r}
                </button>
              ))}
            </p>
          )}
        </div>
      </div>
      <HandPicker
        stats={me.stats}
        threats={look.state === "ok" ? topStats(look.card) : []}
        seed={me.login}
        left={<MiniCard card={me} />}
        right={
          <div className="scout-slot">
            {look.state === "ok" ? (
              <Scout rival={look.card} mine={me} />
            ) : (
              <>
                <CardBack busy={look.state === "loading"} />
                <div className="scout-status" aria-live="polite">
                  {self && <p className="df-hint">Esta é a sua carta</p>}
                  {look.state === "loading" && <p className="scout-loading">Buscando @{look.login}</p>}
                  {look.state === "error" && <p className="df-error">{look.message}</p>}
                </div>
              </>
            )}
          </div>
        }
      />
      <div className="df-foot">
        <div className="df-mode">
          <div className="seg" role="radiogroup" aria-label="Modo">
            {(["desafio", "treino"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>
                {m === "desafio" ? "Desafio" : "Treino"}
              </button>
            ))}
          </div>
          <input type="hidden" name="mode" value={mode} />
          <p className="df-hint">
            {mode === "desafio" ? "O oponente escolhe sem ver a sua mão. Conta no cartel" : "O oponente joga os três maiores stats. Não conta no cartel"}
          </p>
        </div>
        <button className="btn btn-light" type="submit" disabled={pending || self} aria-busy={pending || undefined}>
          <Icon name="swords" />
          {pending ? "Embaralhando as cartas" : mode === "desafio" ? "Enviar desafio" : "Treinar agora"}
        </button>
      </div>
      {state.error && (
        <p className="df-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}

export function AnswerDuelForm({ id, me, rival }: { id: string; me: CardModel; rival: CardModel }) {
  const [state, action, pending] = useActionState(acceptDuelAction, START);
  return (
    <form className="duel-form" action={action}>
      <input type="hidden" name="id" value={id} />
      <HandPicker
        stats={me.stats}
        threats={topStats(rival)}
        seed={`${rival.login}:${me.login}`}
        left={
          <Scout rival={rival} mine={me}>
            <FaceDown />
          </Scout>
        }
        right={<MiniCard card={me} />}
      />
      <div className="df-foot">
        <button className="btn btn-light" type="submit" disabled={pending} aria-busy={pending || undefined}>
          <Icon name="swords" />
          {pending ? "Revelando as mãos" : "Aceitar o duelo"}
        </button>
      </div>
      {state.error && (
        <p className="df-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}

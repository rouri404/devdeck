"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useSyncExternalStore, ViewTransition, type ReactNode } from "react";
import { Icon } from "@/components/ui/Sprite";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { normalizeCode } from "@/lib/match/code";
import { prefersReduced } from "@/components/battle/fx";
import { sound } from "@/lib/sfx";
import { CodeTiles, type TileState } from "./CodeTiles";
import { sitDown } from "./sitting";

type Body = { mode: "desafio" } | { mode: "treino"; opponent: string };

export function useCreate(me?: string) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A página fica escondida (Activity) ao navegar; ao voltar, o botão não pode continuar preso em "Montando a mesa".
  useLayoutEffect(() => () => setPending(false), []);

  async function create(body: Body) {
    setPending(true);
    setError(null);
    try {
      const r = await fetch("/api/v1/matches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await r.json().catch(() => null);
      if (r.status === 401) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- rota do login, não uma página
        location.assign(`/auth/github?next=${encodeURIComponent(location.pathname)}`);
        return;
      }
      if (!r.ok || !json?.id) throw new Error(json?.error?.message ?? "Falha ao criar a luta");
      sitDown({ mode: body.mode, me, them: body.mode === "treino" ? body.opponent : undefined });
      router.push(`/match/${json.id}`, { transitionTypes: ["sit"] });
    } catch (e) {
      setError((e as Error).message);
      setPending(false);
    }
  }
  return { create, pending, error };
}

function Seat({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <ViewTransition name={on ? "sit" : "auto"} share="sit" default="none">
      {children}
    </ViewTransition>
  );
}

export function CreateTableButton({ className = "btn btn-quiet", label = "Criar mesa", me }: { className?: string; label?: string; me?: string }) {
  const { create, pending, error } = useCreate(me);
  return (
    <>
      <Seat on={pending}>
        <button className={className} type="button" onClick={() => create({ mode: "desafio" })} disabled={pending} aria-busy={pending || undefined}>
          <Icon name="swords" />
          {pending ? "Montando a mesa" : label}
        </button>
      </Seat>
      {error && (
        <p className="df-error ma-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function TrainButton({ login, className = "btn btn-quiet" }: { login: string; className?: string }) {
  const { create, pending, error } = useCreate();
  return (
    <>
      <Seat on={pending}>
        <button className={className} type="button" onClick={() => create({ mode: "treino", opponent: login })} disabled={pending} aria-busy={pending || undefined}>
          <Icon name="play" />
          {pending ? "Embaralhando" : `Treinar contra @${login}`}
        </button>
      </Seat>
      {error && (
        <p className="df-error ma-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function TrainForm({ initial = "", recent = [], self }: { initial?: string; recent?: string[]; self?: string }) {
  const { create, pending, error } = useCreate(self);
  const [value, setValue] = useState(initial);
  const [bad, setBad] = useState<string | null>(null);
  const login = normalizeLogin(value);
  const shown = error ?? bad;
  return (
    <form
      className="train"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isValidLogin(login)) return setBad("Login inválido");
        setBad(null);
        create({ mode: "treino", opponent: login });
      }}
    >
      <label className="df-label" htmlFor="train-login">
        Dev do outro lado
      </label>
      <div className="gen">
        <div className="gen-field">
          <Icon name="at" />
          <input
            id="train-login"
            name="opponent"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setBad(null);
            }}
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            placeholder="login do GitHub"
            aria-invalid={shown ? true : undefined}
            aria-describedby="train-help"
          />
        </div>
        <Seat on={pending}>
          <button className="btn btn-light" type="submit" disabled={pending} aria-busy={pending || undefined}>
            <Icon name="play" />
            {pending ? "Embaralhando" : login && isValidLogin(login) ? `Treinar contra @${login}` : "Treinar"}
          </button>
        </Seat>
      </div>
      {recent.length > 0 && (
        <p className="rivals-recent">
          <span>Recentes</span>
          {recent
            .filter((r) => r !== self?.toLowerCase())
            .map((r) => (
              <button key={r} type="button" className="rival-chip" aria-pressed={login === r} onClick={() => setValue(r)}>
                @{r}
              </button>
            ))}
        </p>
      )}
      <p className={`gen-help${shown ? " is-error" : ""}`} id="train-help" aria-live="polite">
        {shown ?? "Contra o computador, com a carta de qualquer dev. Não conta no cartel"}
      </p>
    </form>
  );
}

const CODE_CHAR = /[2-9A-HJKMNP-Z]/;
const noopSub = () => () => {};

export function JoinCodeForm({ invalid = false }: { invalid?: boolean }) {
  const router = useRouter();
  const enhanced = useSyncExternalStore(noopSub, () => true, () => false);
  const [value, setValue] = useState("");
  const [bad, setBad] = useState<string | null>(invalid ? "Código não encontrado" : null);
  const [state, setState] = useState<TileState>("idle");
  const [focused, setFocused] = useState(false);
  const shake = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = state === "checking" || state === "found";
  const input = useRef<HTMLInputElement>(null);
  const nope = () => {
    setState("nope");
    sound.play("nope");
    clearTimeout(shake.current);
    shake.current = setTimeout(() => setState("idle"), 450);
  };

  async function check(code: string) {
    clearTimeout(shake.current);
    setState("checking");
    setBad(null);
    try {
      const r = await fetch(`/api/v1/matches/code/${code}`, { cache: "no-store" });
      const json = await r.json().catch(() => null);
      if (r.ok && json?.id) {
        setState("found");
        sound.play("flip");
        setTimeout(() => router.push(`/match/${json.id}`), prefersReduced() ? 0 : 520);
        return;
      }
      setBad(json?.error?.message ?? "Código não encontrado");
    } catch {
      setBad("Sem conexão");
    }
    nope();
  }

  return (
    <form
      className="join-code"
      id="entrar"
      action="/join"
      method="get"
      onSubmit={(e) => {
        if (!enhanced) {
          if (!normalizeCode(value)) {
            e.preventDefault();
            setBad("O código tem 6 letras e números");
          }
          return;
        }
        e.preventDefault();
        const code = normalizeCode(value);
        if (!code) {
          setBad("O código tem 6 letras e números");
          nope();
          return;
        }
        if (!busy) check(code);
      }}
    >
      <label className="df-label" htmlFor="join-code">
        Entrar com código
      </label>
      <div className="gen">
        <div className={enhanced ? "ct-field" : "gen-field"}>
          {!enhanced && <Icon name="hash" />}
          <input
            ref={input}
            id="join-code"
            name="code"
            value={value}
            onChange={(e) => {
              const raw = e.target.value.toUpperCase();
              const next = enhanced ? Array.from(raw).filter((c) => CODE_CHAR.test(c)).join("").slice(0, 6) : raw;
              if (next.length > value.length) sound.play("deal");
              setValue(next);
              setBad(null);
              if (enhanced && next.length === 6 && next !== value && !busy) check(next);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={enhanced ? 12 : 7}
            spellCheck={false}
            autoCapitalize="characters"
            autoComplete="one-time-code"
            inputMode="text"
            placeholder="K7QM4P"
            aria-invalid={bad ? true : undefined}
            aria-describedby="join-help"
            readOnly={busy}
          />
          {enhanced && <CodeTiles chars={value} state={state} next={focused && state === "idle" ? Math.min(value.length, 5) : undefined} />}
        </div>
        {!enhanced && (
          <button className="btn btn-quiet" type="submit">
            Entrar
          </button>
        )}
      </div>
      <div className="join-foot">
        <p className={`gen-help${bad ? " is-error" : ""}`} id="join-help" aria-live="polite">
          {bad ?? (state === "checking" ? "Conferindo" : state === "found" ? "Sentando à mesa" : "")}
        </p>
        {enhanced && bad && value && (
          <button
            type="button"
            className="join-clear"
            onClick={() => {
              setValue("");
              setBad(null);
              input.current?.focus();
            }}
          >
            Limpar
          </button>
        )}
      </div>
    </form>
  );
}

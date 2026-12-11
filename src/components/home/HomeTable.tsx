"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, ViewTransition, type AnimationEvent, type CSSProperties, type FormEvent } from "react";
import { prefersReduced } from "@/components/battle/fx";
import { handOff } from "@/components/card/arrival";
import { LogoMark } from "@/components/layout/LogoMark";
import { cardFxLeave, cardFxMove } from "@/lib/card-fx";
import { ClickPop, POP_MS } from "@/components/ui/ClickPop";
import { Icon } from "@/components/ui/Sprite";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { sound } from "@/lib/sfx";
import { TableField, type TableFieldHandle } from "./TableField";

const LEAVE = 440;

type Status = { kind: "idle" } | { kind: "error"; text: string } | { kind: "busy"; login: string };

export function HomeTable() {
  const router = useRouter();
  const field = useRef<TableFieldHandle>(null);
  const table = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const mine = useRef<HTMLDivElement>(null);
  const mineIn = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [name, setName] = useState("");
  const [focused, setFocused] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [shake, setShake] = useState(0);
  const busy = status.kind === "busy";
  const [pops, setPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const popped = useRef(0);

  const at = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));

  useEffect(() => {
    const el = input.current;
    if (!el) return;
    if (el.value) setName(normalizeLogin(el.value));
    if (matchMedia("(pointer: fine)").matches && document.activeElement === document.body) el.focus({ preventScroll: true });
    setFocused(document.activeElement === el);
  }, []);

  // A home fica escondida (Activity) ao navegar; ao voltar, a mesa recomeça sem o estado da saída.
  useLayoutEffect(() => {
    const list = timers.current;
    return () => {
      list.splice(0).forEach(clearTimeout);
      setStatus({ kind: "idle" });
      setFocused(false);
    };
  }, []);

  useEffect(() => {
    const main = table.current?.closest("main");
    if (!main) return;
    const down = (e: PointerEvent) => {
      const target = e.target as Element;
      if (e.button !== 0 || prefersReduced() || e.pointerType === "touch" || target.closest("input")) return;
      const pop = { id: ++popped.current, x: e.clientX, y: e.clientY };
      setPops((list) => [...list.slice(-7), pop]);
      setTimeout(() => setPops((list) => list.filter((p) => p.id !== pop.id)), POP_MS);
      field.current?.waveFrom({ getBoundingClientRect: () => new DOMRect(pop.x, pop.y, 0, 0) } as unknown as Element, 0.5);
      // Botão e link já têm o próprio som.
      if (!target.closest("button, a[href]")) sound.play("pop");
    };
    main.addEventListener("pointerdown", down);
    return () => main.removeEventListener("pointerdown", down);
  }, []);

  useEffect(() => {
    if (status.kind !== "busy") return;
    const t = setInterval(() => field.current?.waveFrom(mine.current, 0.45, { text: status.login }), 1300);
    return () => clearInterval(t);
  }, [status]);

  function landed(e: AnimationEvent<HTMLDivElement>, power: number) {
    if (e.target === e.currentTarget && e.animationName.startsWith("deal")) field.current?.waveFrom(e.currentTarget, power);
  }

  function onInput(value: string) {
    const v = normalizeLogin(value);
    if (v.length > name.length && v.startsWith(name)) field.current?.waveFrom(plate.current, 0.42, { text: v.length - name.length > 1 ? v : v.slice(-1), reach: 220 });
    setName(v);
    if (status.kind === "error") setStatus({ kind: "idle" });
  }

  function leave(login: string, from: Element | null) {
    setStatus({ kind: "busy", login });
    router.prefetch(`/u/${login}`);
    field.current?.waveFrom(from, 1.15, { text: login });
    sound.play("deal");
    at(prefersReduced() ? 0 : LEAVE, () => {
      handOff(login);
      router.push(`/u/${login}`, { transitionTypes: ["deal"] });
    });
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const v = normalizeLogin(input.current?.value ?? "");
    const error = !v ? "Informe um usuário" : !isValidLogin(v) ? "Login inválido" : null;
    if (error) {
      setStatus({ kind: "error", text: error });
      setShake((n) => n + 1);
      sound.play("nope");
      input.current?.focus();
      return;
    }
    setName(v);
    leave(v, mine.current);
  }

  const help = status.kind === "error" ? status.text : status.kind === "busy" ? `Buscando @${status.login} no GitHub` : "Só dados públicos";

  return (
    <>
      <TableField ref={field} seed="devdeck" focus={table} clear={text} />
      <div className="fx-layer" aria-hidden="true">
        {pops.map((p) => (
          <ClickPop key={p.id} {...p} />
        ))}
      </div>
      <div className="home-body wrap">
        <div className="home-text" ref={text}>
          <h1>Seu GitHub em carta</h1>
          <p className="home-sub">Stats, raridade e tipo calculados do seu perfil público</p>
          <form className="gen" action="/u" method="get" autoComplete="off" noValidate onSubmit={onSubmit}>
            <label className="sr-only" htmlFor="home-login">
              Usuário do GitHub
            </label>
            <div className="gen-field">
              <Icon name="at" />
              <span className="gen-prefix" aria-hidden="true">
                github.com/
              </span>
              <input
                ref={input}
                id="home-login"
                name="login"
                type="text"
                spellCheck={false}
                autoCapitalize="none"
                placeholder="seu-usuario"
                required
                aria-invalid={status.kind === "error" || undefined}
                aria-describedby="home-help"
                onInput={(e) => onInput(e.currentTarget.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
            </div>
            <button className="btn btn-light" type="submit" data-sfx aria-busy={busy || undefined}>
              {busy ? "Gerando" : "Gerar minha carta"}
            </button>
          </form>
          <p className={`gen-help${status.kind === "error" ? " is-error" : ""}`} id="home-help" aria-live="polite">
            {help}
          </p>
        </div>

        <div className="home-table" ref={table} aria-hidden="true">
          <div className="deck" ref={deck} onAnimationEnd={(e) => landed(e, 0.4)}>
            <LogoMark className="card-back-mark" />
          </div>
          <ViewTransition name={busy ? "dealt" : "auto"} share="dealt" default="none">
            <div
              className={`mine${busy ? " busy" : ""}`}
              ref={mine}
              onAnimationEnd={(e) => landed(e, 0.75)}
              onClick={() => input.current?.focus()}
              onPointerMove={(e) => e.pointerType === "mouse" && !busy && mineIn.current && cardFxMove(mineIn.current, e.clientX, e.clientY, 0.6)}
              onPointerLeave={() => mineIn.current && cardFxLeave(mineIn.current)}
            >
              <div className={`mine-in${shake ? " shake" : ""}`} key={shake} ref={mineIn}>
                <LogoMark className="card-back-mark" />
                <span ref={plate} className={`plate${focused && !busy ? " typing" : ""}`} style={{ "--len": (name || "seu-usuario").length + 1 } as CSSProperties}>
                  <span className="plate-text">
                    @{name}
                    <i className="plate-caret" />
                    {!name && <span className="plate-ph">seu-usuario</span>}
                  </span>
                </span>
              </div>
            </div>
          </ViewTransition>
        </div>
      </div>
    </>
  );
}

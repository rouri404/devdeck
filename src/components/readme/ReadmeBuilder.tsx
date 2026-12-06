"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { isValidLogin, normalizeLogin } from "@/lib/github/login";
import { readmeSnippet } from "@/lib/readme/snippet";
import { Icon } from "@/components/ui/Sprite";

const noop = () => () => {};

type CardInfo = { rarity: string; type: string; ovr: number };
type Opts = { action: boolean; en: boolean; light: boolean };

const OPTIONS: Array<[keyof Opts, string, string]> = [
  ["action", "Atualizar a carta todo dia", "A GitHub Action baixa a carta às 06h17 UTC e só faz commit quando algo muda. Sem ela, o README aponta direto para o devdeck"],
  ["en", "Carta em inglês", "Os mesmos seis stats, com rótulos em inglês"],
  ["light", "Tema claro", "Moldura clara, para READMEs de fundo branco"],
];

export function ReadmeBuilder({ initialLogin }: { initialLogin: string }) {
  const [login, setLogin] = useState(initialLogin);
  const [draft, setDraft] = useState(initialLogin);
  const [error, setError] = useState<string | null>(null);
  const [opts, setOpts] = useState<Opts>({ action: true, en: false, light: false });
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  const [info, setInfo] = useState<{ login: string; card: CardInfo | null; problem: string | null } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!login) return;
    let live = true;
    fetch(`/api/v1/users/${login}`)
      .then(async (r) => {
        const body = await r.json();
        if (!live) return;
        setInfo(r.ok ? { login, card: { rarity: body.rarity.tier, type: body.type, ovr: body.ovr }, problem: null } : { login, card: null, problem: body.error?.message ?? "Não foi possível carregar a carta" });
      })
      .catch(() => live && setInfo({ login, card: null, problem: "Não foi possível carregar a carta" }));
    return () => {
      live = false;
    };
  }, [login]);

  const theme = opts.light ? "light" : "dark";
  const lang = opts.en ? "en" : "pt";
  const card = info?.login === login ? info.card : null;
  const s = login ? readmeSnippet({ login, origin: origin || "https://devdeck.example", mode: opts.action ? "action" : "direct", theme, lang, card }) : null;
  const q = [opts.light && "theme=light", opts.en && "lang=en"].filter(Boolean).join("&");

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
    } catch {
      setCopied("erro");
    }
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <>
      <form
        className="challenge r-login"
        onSubmit={(e) => {
          e.preventDefault();
          const v = normalizeLogin(draft);
          if (!isValidLogin(v)) return setError("Esse não parece um usuário do GitHub");
          setError(null);
          setLogin(v);
          history.replaceState(null, "", `/readme?login=${v}`);
        }}
      >
        <label className="challenge-label" htmlFor="r-login">
          Seu usuário do GitHub
        </label>
        <div className="gen">
          <div className="gen-field">
            <Icon name="at" />
            <input id="r-login" value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} autoCapitalize="none" placeholder="seu-usuario" aria-invalid={error ? true : undefined} aria-describedby="r-help" />
          </div>
          <button className="btn btn-light" type="submit">
            Gerar o código
          </button>
        </div>
        <p className={`gen-help${error ? " is-error" : ""}`} id="r-help" aria-live="polite">
          {error ?? (info?.login === login && info.problem ? info.problem : "A carta usa só dados públicos do GitHub")}
        </p>
      </form>

      {login && (
        <div className="readme-grid r-grid">
          <div className="r-left">
            <div className="opts">
              {OPTIONS.map(([key, title, desc]) => (
                <div key={key} className={`opt${opts[key] ? " on" : ""}`}>
                  <div>
                    <p className="opt-title" id={`o-${key}`}>
                      {title}
                    </p>
                    <p className="opt-desc">{desc}</p>
                  </div>
                  <button className="switch" type="button" role="switch" aria-checked={opts[key]} aria-labelledby={`o-${key}`} onClick={() => setOpts((o) => ({ ...o, [key]: !o[key] }))}>
                    <span className="knob" />
                  </button>
                </div>
              ))}
            </div>
            <figure className={`r-preview${opts.light ? " is-light" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- é a própria imagem servida para o README */}
              <img src={`/card/${login}.svg${q ? `?${q}` : ""}`} alt={s?.markdown.match(/\[!\[([^\]]+)\]/)?.[1] ?? ""} width={400} height={560} />
              <figcaption>Prévia, igual à imagem que o README vai mostrar</figcaption>
            </figure>
          </div>
          <div className="r-right">
            <div className="code">
              <div className="code-bar">
                <span className="file">
                  <Icon name="file" />
                  <span id="r-md">README.md</span>
                </span>
                <button className="btn btn-code" type="button" onClick={() => copy(s!.markdown, "md")}>
                  <Icon name={copied === "md" ? "check" : "copy"} />
                  <span>{copied === "md" ? "Copiado" : "Copiar"}</span>
                </button>
              </div>
              <pre aria-labelledby="r-md">
                <code>{s?.markdown}</code>
              </pre>
            </div>
            {s?.workflow && (
              <div className="code">
                <div className="code-bar">
                  <span className="file">
                    <Icon name="file" />
                    <span id="r-yml">.github/workflows/devdeck.yml</span>
                  </span>
                  <button className="btn btn-code" type="button" onClick={() => copy(s.workflow!, "yml")}>
                    <Icon name={copied === "yml" ? "check" : "copy"} />
                    <span>{copied === "yml" ? "Copiado" : "Copiar"}</span>
                  </button>
                </div>
                <pre aria-labelledby="r-yml">
                  <code>{s.workflow}</code>
                </pre>
              </div>
            )}
            <ol className="r-steps">
              {opts.action ? (
                <>
                  <li>Crie o repositório {login}/{login}, se ainda não existir. O README dele aparece no seu perfil</li>
                  <li>Salve o workflow em .github/workflows/devdeck.yml e rode uma vez pela aba Actions</li>
                  <li>Cole a linha do README onde quiser a carta</li>
                </>
              ) : (
                <li>Cole a linha no README do repositório {login}/{login}. O GitHub guarda a imagem em cache por algumas horas</li>
              )}
            </ol>
            {copied === "erro" && <p className="gen-help is-error">Não deu para copiar. Selecione o código e copie</p>}
          </div>
        </div>
      )}
    </>
  );
}

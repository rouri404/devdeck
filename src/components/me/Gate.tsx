import { Icon } from "@/components/ui/Sprite";
import { loginAvailable } from "@/lib/auth/current";
import type { LoadErrorCode } from "@/lib/card/service";

export function SignIn({ next }: { next: string }) {
  return (
    <section className="me-empty" aria-labelledby="me-empty-h">
      <h1 id="me-empty-h">Entre com o GitHub</h1>
      {loginAvailable() ? (
        <a className="btn btn-light" href={`/auth/github?next=${encodeURIComponent(next)}`}>
          <Icon name="github" />
          Entrar com o GitHub
        </a>
      ) : (
        <p className="muted">Login indisponível neste servidor</p>
      )}
    </section>
  );
}

export function CardDown({ code }: { code: LoadErrorCode }) {
  const text: Partial<Record<LoadErrorCode, string>> = {
    RATE_LIMITED: "Limite do GitHub atingido. Tente mais tarde",
    UPSTREAM: "GitHub indisponível. Tente mais tarde",
    NO_TOKEN: "GITHUB_TOKEN ausente no servidor",
    BAD_TOKEN: "GITHUB_TOKEN recusado pelo GitHub",
  };
  return (
    <section className="me-empty" aria-labelledby="me-empty-h">
      <h1 id="me-empty-h">Carta indisponível</h1>
      <p className="lead">{text[code] ?? "Tente mais tarde"}</p>
    </section>
  );
}

export function MainSkeleton() {
  return (
    <div className="me-skel" aria-busy="true">
      <p className="u-status" role="status">
        <Icon name="search" />
        Carregando
      </p>
    </div>
  );
}

import { Icon } from "@/components/ui/Sprite";
import { loginAvailable } from "@/lib/auth/current";
import type { LoadErrorCode } from "@/lib/card/service";

export function SignIn({ next }: { next: string }) {
  return (
    <section className="me-empty" aria-labelledby="me-empty-h">
      <h1 id="me-empty-h">Entre para ver o seu painel</h1>
      <p className="lead">O painel junta a sua carta, o Codex, as batalhas e a evolução num lugar só</p>
      {loginAvailable() ? (
        <a className="btn btn-light" href={`/auth/github?next=${encodeURIComponent(next)}`}>
          <Icon name="github" />
          Entrar com o GitHub
        </a>
      ) : (
        <p className="muted">O login com o GitHub não está configurado neste servidor</p>
      )}
    </section>
  );
}

export function CardDown({ code }: { code: LoadErrorCode }) {
  const text: Partial<Record<LoadErrorCode, string>> = {
    RATE_LIMITED: "O GitHub limitou as consultas por agora. Tente de novo em alguns minutos",
    UPSTREAM: "O GitHub não respondeu agora. Tente de novo em alguns minutos",
    NO_TOKEN: "Falta configurar o GITHUB_TOKEN no servidor",
    BAD_TOKEN: "O token do servidor foi recusado",
  };
  return (
    <section className="me-empty" aria-labelledby="me-empty-h">
      <h1 id="me-empty-h">Não conseguimos carregar a sua carta agora</h1>
      <p className="lead">{text[code] ?? "Tente de novo em alguns minutos"}</p>
    </section>
  );
}

export function MainSkeleton() {
  return (
    <div className="me-skel" aria-busy="true">
      <p className="u-status" role="status">
        <Icon name="search" />
        Montando o seu painel
      </p>
    </div>
  );
}

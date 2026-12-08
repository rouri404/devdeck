import { Icon } from "@/components/ui/Sprite";
import { loginAvailable } from "@/lib/auth/current";

export function SignIn() {
  return (
    <section className="me-gate wrap" aria-labelledby="me-gate-h">
      <h1 id="me-gate-h">Entre com o GitHub</h1>
      {loginAvailable() ? (
        <a className="btn btn-light" href="/auth/github?next=%2Fme">
          <Icon name="github" />
          Entrar com o GitHub
        </a>
      ) : (
        <p className="lead">Login indisponível neste servidor</p>
      )}
    </section>
  );
}

export function PanelSkeleton() {
  return (
    <div className="me-skel wrap" aria-busy="true">
      <p className="sr-only" role="status">
        Carregando
      </p>
      <div className="u-slot" aria-hidden="true" />
    </div>
  );
}

import Link from "next/link";

// O nome leva ao perfil; a linha inteira continua levando à luta pela camada de baixo.
export function Rival({ login }: { login: string }) {
  return (
    <Link className="rival" href={`/u/${login}`}>
      @{login}
    </Link>
  );
}

export function RowCover({ href, label }: { href: string; label: string }) {
  return <Link className="row-cover" href={href} aria-label={label} />;
}

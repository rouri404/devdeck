import Link from "next/link";
import { currentUser, loginAvailable } from "@/lib/auth/current";
import { Icon } from "@/components/ui/Sprite";
import { cachedWaiting } from "@/lib/duel/cached";

export async function NavUser({ next = "/battle" }: { next?: string }) {
  const user = await currentUser();
  if (!user) {
    if (!loginAvailable()) return null;
    return (
      <a className="nav-login" href={`/auth/github?next=${encodeURIComponent(next)}`}>
        <Icon name="github" />
        Entrar
      </a>
    );
  }
  const waiting = await cachedWaiting(user.login, new Date()).catch(() => 0);
  return (
    <details className="nav-user">
      <summary aria-label={waiting ? `Conta de @${user.login}, ${waiting} desafio${waiting > 1 ? "s" : ""} esperando resposta` : `Conta de @${user.login}`}>
        {waiting > 0 && <span className="nav-badge tnum" aria-hidden="true">{waiting}</span>}
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno
          <img src={`${user.avatarUrl}${user.avatarUrl.includes("?") ? "&" : "?"}s=64`} alt="" width={28} height={28} />
        ) : (
          <span className="nav-user-dot" aria-hidden="true">{user.login[0]}</span>
        )}
      </summary>
      <div className="nav-user-menu">
        <p className="nav-user-who">@{user.login}</p>
        <Link href="/me">Meus status</Link>
        <Link href={`/u/${user.login}`}>Minha carta</Link>
        <Link href="/battle">
          Minhas batalhas
          {waiting > 0 && <span className="menu-count tnum">{waiting} {waiting === 1 ? "desafio" : "desafios"}</span>}
        </Link>
        <form action="/auth/logout" method="post">
          <button type="submit">
            <Icon name="logout" />
            Sair
          </button>
        </form>
      </div>
    </details>
  );
}

export function NavUserFallback() {
  return <span className="nav-user-skel" aria-hidden="true" />;
}

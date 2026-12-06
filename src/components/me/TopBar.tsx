import Link from "next/link";
import { Icon } from "@/components/ui/Sprite";
import { meData } from "@/lib/me/load";
import { Crumb } from "./SideNav";

const left = (iso: string, now: Date) => {
  const h = Math.max(1, Math.round((new Date(iso).getTime() - now.getTime()) / 3_600_000));
  return h >= 48 ? `${Math.round(h / 24)} dias para responder` : `${h} h para responder`;
};

export function TopBarFallback() {
  return (
    <>
      <Crumb />
      <span className="bar-skel" aria-hidden="true" />
    </>
  );
}

export async function TopBar() {
  const me = await meData();
  if (!me) return <Crumb />;
  const { user, waiting, now } = me;
  const initials = (user.name ?? user.login)
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const short = user.name ? user.name.split(/\s+/).slice(0, 2).map((w, i) => (i ? `${w[0]}.` : w)).join(" ") : user.login;

  return (
    <>
      <Crumb />
      <div className="bar-user">
        <details className="bar-pop">
          <summary className="icon-btn" aria-label={waiting.length ? `${waiting.length} desafio${waiting.length > 1 ? "s" : ""} esperando você` : "Nenhum desafio esperando você"}>
            <Icon name="bell" />
            {waiting.length > 0 && (
              <span className="bar-badge tnum" aria-hidden="true">
                {waiting.length}
              </span>
            )}
          </summary>
          <div className="pop">
            <p className="pop-h">Esperando você</p>
            {waiting.length ? (
              <ul className="pop-list">
                {waiting.slice(0, 5).map((d) => (
                  <li key={d.id}>
                    <Link href={`/duel/${d.id}`}>
                      <span>@{d.challenger.card.login} desafiou você</span>
                      <span className="pop-meta">{left(d.expiresAt, now)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pop-empty">Nenhum desafio esperando resposta</p>
            )}
            <Link className="pop-all" href="/me/battles">
              Ver todas as batalhas
            </Link>
          </div>
        </details>
        <details className="bar-pop">
          <summary className="chip" aria-label={`Conta de @${user.login}`}>
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- avatar externo pequeno
              <img className="av" src={`${user.avatarUrl}${user.avatarUrl.includes("?") ? "&" : "?"}s=48`} alt="" width={24} height={24} />
            ) : (
              <span className="av">{initials}</span>
            )}
            <span className="chip-name">{short}</span>
            <Icon name="chevron" />
          </summary>
          <div className="pop">
            <p className="pop-h">@{user.login}</p>
            <Link href={`/u/${user.login}`}>Minha carta pública</Link>
            <Link href="/">Página inicial</Link>
            <form action="/auth/logout" method="post">
              <button type="submit">
                <Icon name="logout" />
                Sair
              </button>
            </form>
          </div>
        </details>
      </div>
    </>
  );
}

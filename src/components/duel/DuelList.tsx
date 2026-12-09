import { Rival, RowCover } from "@/components/ui/RowLinks";
import type { Duel } from "@/lib/duel/service";

const day = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });

function outcome(d: Duel, me: string) {
  if (d.status === "expirado") return { text: "expirou", cls: "muted" };
  if (d.status === "pendente") return { text: "pendente", cls: "muted" };
  const w = d.result?.winner;
  if (w === "empate") return { text: "empate", cls: "draw" };
  const meIsA = d.challenger.card.login.toLowerCase() === me.toLowerCase();
  const won = (w === "a") === meIsA;
  return { text: won ? "vitória" : "derrota", cls: won ? "won" : "lost" };
}

function detail(d: Duel, meIsA: boolean) {
  const r = d.result;
  const tag = d.mode === "treino" ? "treino" : "desafio";
  if (!r) return tag;
  const [mine, theirs] = meIsA ? [r.score.a, r.score.b] : [r.score.b, r.score.a];
  return `${tag}, ${mine} a ${theirs}`;
}

export function DuelList({ title, duels, me, empty }: { title: string; duels: Duel[]; me: string; empty: string }) {
  return (
    <section className="dl" aria-label={title}>
      <h2 className="dl-title">
        {title} <span className="tnum">{duels.length}</span>
      </h2>
      {duels.length === 0 ? (
        <p className="dl-empty">{empty}</p>
      ) : (
        <ul>
          {duels.map((d) => {
            const meIsA = d.challenger.card.login.toLowerCase() === me.toLowerCase();
            const rival = meIsA ? d.opponent.login : d.challenger.card.login;
            const o = outcome(d, me);
            return (
              <li key={d.id}>
                <div className="dl-row">
                  <span className="dl-who">
                    {meIsA ? "você contra" : "desafio de"} <strong><Rival login={rival} /></strong>
                  </span>
                  <span className="dl-mode">{detail(d, meIsA)}</span>
                  <span className={`dl-out ${o.cls}`}>{o.text}</span>
                  <span className="dl-day tnum">{day(d.createdAt)}</span>
                  <RowCover href={`/duel/${d.id}`} label={`Abrir o duelo com @${rival}`} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

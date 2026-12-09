import { Rival, RowCover } from "@/components/ui/RowLinks";
import { tableOf, type MatchSummary } from "@/lib/match/repo";

const LIVE_MS = 55 * 60 * 1000;
const day = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });

export function MatchList({ title, matches, me, now }: { title: string; matches: MatchSummary[]; me: string; now: number }) {
  const l = me.toLowerCase();
  return (
    <section className="dl" aria-label={title}>
      <h2 className="dl-title">
        {title} <span className="tnum">{matches.length}</span>
      </h2>
      {matches.length === 0 ? (
        <p className="dl-empty">Nenhuma</p>
      ) : (
        <ul>
          {matches.map((m) => {
            const side = m.a === l ? "a" : "b";
            const rival = side === "a" ? m.b : m.a;
            const out = m.winner === "empate" ? { text: "empate", cls: "draw" } : m.winner === side ? { text: "vitória", cls: "won" } : { text: "derrota", cls: "lost" };
            const live = now - new Date(m.finishedAt).getTime() < LIVE_MS;
            return (
              <li key={m.id}>
                <div className="dl-row">
                  <span className="dl-who">
                    você contra <strong><Rival login={rival} /></strong>
                  </span>
                  <span className="dl-mode">{m.mode === "treino" ? "treino" : "desafio ao vivo"}</span>
                  <span className={`dl-out ${out.cls}`}>{out.text}</span>
                  <span className="dl-day tnum">{day(m.finishedAt)}</span>
                  {live && <RowCover href={`/match/${tableOf(m.id)}`} label={`Abrir a mesa contra @${rival}`} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

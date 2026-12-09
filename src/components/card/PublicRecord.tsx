import { io } from "next/cache";
import { matchRepo } from "@/lib/match/deps";
import { prefsRepo } from "@/lib/prefs/repo";
import { Rival } from "@/components/ui/RowLinks";

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

export async function PublicRecord({ login }: { login: string }) {
  await io();
  const l = login.toLowerCase();
  const hidden = await prefsRepo()
    .historyHidden(l)
    .catch(() => true);
  if (hidden) return null;
  const repo = matchRepo();
  const [rec, recent] = await Promise.all([
    repo.record(l).catch(() => null),
    repo.recent(l, 30).catch(() => []),
  ]);
  const rows = recent.filter((m) => m.mode === "desafio").slice(0, 5);
  if (!rec) return null;
  return (
    <section className="pub-rec wrap" aria-labelledby="pub-rec-h">
      <h2 className="me-h" id="pub-rec-h">
        Lutas ao vivo
        {rows.length > 0 && (
          <span className="me-tally tnum">
            <b>{rec.v}</b> {rec.v === 1 ? "vitória" : "vitórias"} <b>{rec.d}</b>{" "}
            {rec.d === 1 ? "derrota" : "derrotas"} <b>{rec.e}</b>{" "}
            {rec.e === 1 ? "empate" : "empates"}
          </span>
        )}
      </h2>
      {rows.length === 0 && <p className="me-empty">Nenhuma luta ao vivo</p>}
      <ul className="me-rows">
        {rows.map((m) => {
          const side = m.a === l ? "a" : "b";
          const out =
            m.winner === "empate"
              ? { text: "empate", cls: "draw" }
              : m.winner === side
                ? { text: "vitória", cls: "won" }
                : { text: "derrota", cls: "lost" };
          return (
            <li key={m.id}>
              <div className="me-row">
                <span className="me-who">
                  <Rival login={side === "a" ? m.b : m.a} />
                </span>
                <span className={`me-out ${out.cls}`}>{out.text}</span>
                <span className="me-when tnum">{day(m.finishedAt)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

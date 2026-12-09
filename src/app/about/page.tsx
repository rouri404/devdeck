import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/layout/Nav";
import { CATALOG } from "@/lib/rules/codex";
import { ADVANTAGE_LINE, CYCLE } from "@/lib/rules/element";
import { STAGES } from "@/lib/rules/evolution";
import { RARITY } from "@/lib/rules/rarity";
import { RULES_VERSION } from "@/lib/rules/version";

export const metadata: Metadata = { title: "Como calculamos, devdeck" };

const n = (v: number) => v.toLocaleString("pt-BR");

const STATS: Array<[string, string, string, string]> = [
  ["poder", "Impacto", "normLog(estrelas, 10.000)", "10 mil estrelas nos seus repositórios"],
  ["constância", "Regularidade", "normLin(dias ativos no ano, 250)", "250 dias com contribuição no último ano"],
  ["velocidade", "Volume recente", "normLog(commits no ano, 2.000)", "2 mil commits no último ano"],
  ["sinergia", "Colaboração", "normLog(PRs + reviews + issues × 0,5, 500)", "500 interações no último ano"],
  ["versatilidade", "Amplitude", "normLin(espécies no Codex, 12)", "12 linguagens"],
  ["carisma", "Alcance", "normLog(seguidores, 10.000)", "10 mil seguidores"],
];
const LEVELS = ["ovo", "filhote", "jovem", "adulto", "ancião", "mítico"];

export default function SobrePage() {
  const byType = (t: string) =>
    CATALOG.filter((e) => e.type === t)
      .map((e) => e.linguistName)
      .slice(0, 6)
      .join(", ");
  return (
    <>
      <Nav current="/about" />
      <main className="wrap b-main doc" id="conteudo">
        <header className="b-head">
          <h1>Como calculamos</h1>
          <p className="lead">
            Toda carta sai de dados públicos do GitHub, com as fórmulas desta página. Para os mesmos dados, a carta é sempre a mesma.
            Versão das regras: {RULES_VERSION}
          </p>
        </header>

        <section className="u-block" aria-labelledby="d-data">
          <h2 id="d-data">De onde vêm os números</h2>
          <p>
            Estrelas, repositórios e linguagens contam só os seus repositórios públicos que não são fork. Projetos de organizações ou
            de outras pessoas ficam de fora, para que um PR num projeto famoso não vire poder emprestado. Já commits, PRs, reviews,
            issues e dias ativos contam toda a sua contribuição pública no último ano, em qualquer repositório
          </p>
        </section>

        <section className="u-block" aria-labelledby="d-stats">
          <h2 id="d-stats">Os seis stats, de 0 a 99</h2>
          <p>
            normLog(x, ref) = 99 × ln(1 + x) / ln(1 + ref), e normLin(x, ref) = 99 × x / ref, arredondados e limitados a 99. A escala
            logarítmica impede que números enormes esmaguem todo mundo e dá a quem começa uma carta que ainda sobe rápido
          </p>
          <table className="doc-table">
            <thead>
              <tr>
                <th scope="col">Stat</th>
                <th scope="col">Mede</th>
                <th scope="col">Fórmula</th>
                <th scope="col">Vale 99 com</th>
              </tr>
            </thead>
            <tbody>
              {STATS.map(([s, m, f, r]) => (
                <tr key={s}>
                  <td>{s}</td>
                  <td>{m}</td>
                  <td className="mono">{f}</td>
                  <td>{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            O OVR é a média ponderada: poder 25%, constância 20%, velocidade 20%, sinergia 15%, versatilidade 10% e carisma 10%. Os
            dois stats mais altos viram os golpes da carta
          </p>
        </section>

        <section className="u-block" aria-labelledby="d-rarity">
          <h2 id="d-rarity">Raridade</h2>
          <p>
            score = 0,6 × normLog(estrelas, 5.000) + 0,4 × normLog(contribuições nos últimos 90 dias, 400). Abaixo de {RARITY.rara} a
            carta é comum, de {RARITY.rara} a {RARITY.lendaria - 1} é rara, e a partir de {RARITY.lendaria} é lendária
          </p>
          <ul className="doc-list">
            <li>Com {n(RARITY.minStarsForRare)} estrelas ou mais, a carta é no mínimo rara, mesmo parada</li>
            <li>
              Lendária exige {n(RARITY.minStarsForRare)} estrelas e pelo menos {RARITY.minA90ForLegendary} contribuições nos últimos 90
              dias
            </li>
            <li>Sem nenhuma contribuição em 90 dias, o máximo é rara</li>
          </ul>
        </section>

        <section className="u-block" aria-labelledby="d-type">
          <h2 id="d-type">Tipo e vantagem</h2>
          <p>O tipo vem da espécie de maior nível no seu Codex. No empate, ganha a que tem mais código. Sem linguagem, o tipo é neutro</p>
          <table className="doc-table">
            <thead>
              <tr>
                <th scope="col">Tipo</th>
                <th scope="col">Algumas linguagens</th>
                <th scope="col">Vence</th>
              </tr>
            </thead>
            <tbody>
              {CYCLE.map((t, i) => (
                <tr key={t}>
                  <td>
                    <span className="u-chip" data-type={t}>
                      <i className="dot" aria-hidden="true" />
                      {t}
                    </span>
                  </td>
                  <td>{byType(t)}</td>
                  <td>
                    {CYCLE[(i + 1) % CYCLE.length]}: {ADVANTAGE_LINE[t]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Na batalha, quem tem vantagem de tipo multiplica todos os stats por 1,15. Neutro não tem vantagem nem desvantagem</p>
        </section>

        <section className="u-block" aria-labelledby="d-codex">
          <h2 id="d-codex">Codex de linguagens</h2>
          <p>
            Um repositório conta para uma linguagem quando ela é a principal dele ou tem pelo menos 20% do código. Cada linguagem com
            um repositório vira uma espécie, e o nível sobe a cada vez que o número de repositórios dobra. O catálogo tem{" "}
            {CATALOG.length} espécies numeradas pelo ano em que a linguagem surgiu
          </p>
          <ol className="doc-steps">
            {LEVELS.map((l, i) => (
              <li key={l}>
                <strong>{l}</strong>
                <span>{i === 5 ? "32 ou mais repositórios" : i === 0 ? "1 repositório" : `${2 ** i} a ${2 ** (i + 1) - 1}`}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="u-block" aria-labelledby="d-evolution">
          <h2 id="d-evolution">Evolução</h2>
          <p>
            Cada ano rende XP: commits (até 5.000 por ano) × 1, PRs × 5, reviews × 3, issues × 2 e repositórios criados × 10. Cada ano
            de conta soma mais 100. A moldura da carta engrossa a cada estágio
          </p>
          <ol className="doc-steps">
            {STAGES.map(([s, xp]) => (
              <li key={s}>
                <strong>{s}</strong>
                <span>{xp === 0 ? "desde o primeiro dia" : `${n(xp)} xp`}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="u-block" aria-labelledby="d-battle">
          <h2 id="d-battle">Batalha</h2>
          <p>
            Seis rodadas, uma por stat, sempre na mesma ordem. O maior valor leva a rodada, e diferença menor que 1 é empate. Vence
            quem levar mais rodadas. No empate, decide a soma dos valores, depois o XP, e por fim fica o empate técnico. Não há
            sorteio: a mesma dupla sempre dá o mesmo resultado
          </p>
        </section>

        <section className="u-block" aria-labelledby="d-privacy">
          <h2 id="d-privacy">Privacidade</h2>
          <p>
            O devdeck lê só o que qualquer pessoa vê no seu perfil público, e não guarda nada além de um cache de até 7 dias e de uma contagem de visitas sem identificar ninguém. Quem entra com o GitHub tem lutas ao vivo, e as cinco últimas aparecem no perfil público. Dá para esconder isso em Meus status. A opção
            de tirar a sua carta da coleção chega na próxima versão. A carta mede atividade pública no GitHub, não o valor de uma
            pessoa
          </p>
        </section>

        <div className="u-actions">
          <Link className="btn btn-light" href="/#top">
            Gerar minha carta
          </Link>
        </div>
      </main>
    </>
  );
}

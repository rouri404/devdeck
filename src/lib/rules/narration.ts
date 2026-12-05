import type { StatKey } from "@/lib/types";

// §4.7, item 8: a narração brinca com o resultado, nunca com a pessoa.
// Marcadores: {vencedor} e {oponente}, trocados por "@login".

export type Band = "apertada" | "clara" | "massacre";
type Three = [string, string, string];

export const NARRATION: Record<StatKey, Record<Band, Three>> = {
  poder: {
    apertada: [
      "{vencedor} leva o poder por um fio de estrela",
      "Poder quase empatado, mas {vencedor} tinha uma estrela a mais no bolso",
      "{vencedor} e {oponente} brilham juntos, e {vencedor} brilha um pouco mais",
    ],
    clara: [
      "{vencedor} acende o repositório e ganha o poder com folga",
      "As estrelas de {vencedor} pesam mais nesta rodada",
      "{vencedor} mostra o portfólio e leva o poder",
    ],
    massacre: [
      "{vencedor} chega com uma constelação inteira e leva o poder",
      "Golpe crítico de {vencedor}: o poder vem de anos de estrelas",
      "{vencedor} abre o repositório mais famoso e a rodada acaba ali",
    ],
  },
  constancia: {
    apertada: [
      "{vencedor} apareceu num dia a mais e leva a constância",
      "Constância decidida no calendário, por pouco, a favor de {vencedor}",
      "{vencedor} e {oponente} quase empatam em dias ativos, e {vencedor} passa na frente",
    ],
    clara: [
      "O calendário de {vencedor} tem menos buracos e vence a rodada",
      "{vencedor} commita faça chuva ou faça sol e leva a constância",
      "Rotina firme: a constância é de {vencedor}",
    ],
    massacre: [
      "{vencedor} tem um calendário quase todo verde e leva a constância",
      "Uma ofensiva longa de {vencedor} decide a constância de uma vez",
      "{vencedor} não pula um dia e leva a rodada com sobra",
    ],
  },
  velocidade: {
    apertada: [
      "{vencedor} empurra um commit a mais e leva a velocidade",
      "Velocidade decidida no último push, a favor de {vencedor}",
      "Foi no detalhe: {vencedor} chega um instante antes",
    ],
    clara: [
      "{vencedor} acelera os commits e passa na frente",
      "Ritmo forte de {vencedor} na velocidade",
      "{vencedor} faz o deploy primeiro e leva a rodada",
    ],
    massacre: [
      "{vencedor} commita mais rápido do que o CI consegue rodar",
      "Golpe crítico: {vencedor} está em outra marcha",
      "{vencedor} já está no próximo commit quando a rodada termina",
    ],
  },
  sinergia: {
    apertada: [
      "{vencedor} leva a sinergia por um review a mais",
      "Sinergia apertada, e {vencedor} aprova o PR primeiro",
      "{vencedor} e {oponente} colaboram bem, e {vencedor} um pouco mais",
    ],
    clara: [
      "{vencedor} junta o time e leva a sinergia",
      "Os pull requests de {vencedor} decidem a rodada",
      "{vencedor} revisa, comenta e vence com folga",
    ],
    massacre: [
      "{vencedor} é a pessoa que todo time quer no review",
      "Golpe crítico de colaboração: a sinergia é toda de {vencedor}",
      "{vencedor} abre PR, revisa PR e leva a rodada inteira",
    ],
  },
  versatilidade: {
    apertada: [
      "{vencedor} conhece uma linguagem a mais e leva a rodada",
      "Versatilidade quase empatada, e {vencedor} desempata no Codex",
      "{vencedor} tira uma espécie rara do bolso no último segundo",
    ],
    clara: [
      "O Codex de {vencedor} é mais variado e vence a versatilidade",
      "{vencedor} troca de linguagem no meio da rodada e ganha",
      "{vencedor} mostra mais espécies e leva a rodada",
    ],
    massacre: [
      "{vencedor} fala tantas linguagens que a rodada vira congresso poliglota",
      "Golpe crítico: o Codex de {vencedor} parece um catálogo inteiro",
      "{vencedor} responde em uma linguagem diferente a cada pergunta",
    ],
  },
  carisma: {
    apertada: [
      "{vencedor} ganha o carisma por um seguidor",
      "Carisma decidido no detalhe, a favor de {vencedor}",
      "{vencedor} e {oponente} têm plateia, e a de {vencedor} é um pouco maior",
    ],
    clara: [
      "A plateia de {vencedor} faz barulho e decide o carisma",
      "{vencedor} leva o carisma com uma boa leva de seguidores",
      "{vencedor} anuncia o release e leva a rodada",
    ],
    massacre: [
      "{vencedor} chega com fã-clube e leva o carisma",
      "Golpe crítico de carisma: todo mundo segue {vencedor}",
      "{vencedor} lota o auditório e a rodada termina em aplauso",
    ],
  },
};

export const STAT_LABEL: Record<StatKey, string> = {
  poder: "poder", constancia: "constância", velocidade: "velocidade",
  sinergia: "sinergia", versatilidade: "versatilidade", carisma: "carisma",
};

/** Rodada empatada (diferença menor que 1). */
export const DRAW_NARRATION = "Empate em {stat}: ninguém perde ponto nesta rodada";

/** Frase de consolo do veredito. {oponente} é quem perdeu a batalha. */
export const CONSOLATION: string[] = [
  "{oponente} guarda a carta para a revanche",
  "{oponente} sai com lições anotadas para a próxima",
  "{oponente} volta para o deck e treina para a revanche",
];

export const MIRROR_VERDICT = "Você enfrentou seu maior rival: você mesmo";
export const TECH_DRAW_VERDICT = "Empate técnico. As duas cartas voltam para o deck";

export function bandOf(margin: number): Band {
  return margin < 5 ? "apertada" : margin <= 20 ? "clara" : "massacre";
}

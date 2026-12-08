# duel Specification

## Purpose
Transformar a batalha em jogo: cada dev monta em segredo uma mão de três stats, e o duelo premia quem lê a carta do oponente e escolhe o contra-ataque certo, com cartel de vitórias e link de replay.

## Requirements

### Requirement: Mão de três stats
Cada lado SHALL escolher três stats diferentes, em ordem. A rodada N MUST pôr o N-ésimo stat de um lado contra o N-ésimo do outro.

#### Scenario: Mão inválida
- **WHEN** a mão tem stat repetido, stat desconhecido ou tamanho diferente de três
- **THEN** o duelo não é criado e o formulário pede três stats diferentes

### Requirement: Valor efetivo
O valor efetivo de uma rodada SHALL ser `stat × tipo × contra-ataque × embalo`, com vantagem de tipo 1,15 (o mesmo ciclo da batalha), contra-ataque 1,2 e embalo 1,05. O contra-ataque segue o anel poder → carisma → sinergia → versatilidade → constância → velocidade → poder, em que cada stat vence o seguinte. O embalo MUST valer só para quem venceu a rodada anterior.

#### Scenario: Contra-ataque
- **WHEN** um lado joga poder 50 e o outro joga carisma 50, sem vantagem de tipo
- **THEN** o poder efetivo é 60 e vence a rodada

#### Scenario: Embalo
- **WHEN** um lado vence a rodada 1
- **THEN** o stat dele na rodada 2 é multiplicado por 1,05

### Requirement: Resultado
Uma rodada com diferença menor que 1 SHALL empatar. Vence o duelo quem levar mais rodadas; empatando, decide a maior soma dos valores efetivos; empatando também, decide o maior XP acumulado; só com XP igual o duelo empata. Trocar os lados MUST espelhar o resultado.

#### Scenario: Desempate pela soma
- **WHEN** cada lado vence uma rodada e a terceira empata
- **THEN** vence quem tiver a maior soma dos três valores efetivos

#### Scenario: Desempate pelo XP
- **WHEN** as rodadas e a soma dos valores efetivos empatam
- **THEN** vence quem tiver mais XP acumulado

### Requirement: Desafio
A criação de novos duelos por escrito SHALL ficar encerrada desde a luta ao vivo (`specs/live-match`); duelos pendentes MUST continuar podendo ser respondidos até expirar, e os concluídos continuam públicos. Um dev logado podia desafiar qualquer usuário do GitHub que tenha carta. O desafio fica pendente por 7 dias, só o dev desafiado logado MUST poder responder, e a mão de quem desafiou MUST ficar escondida até a resposta. O resultado entra no cartel (vitórias, derrotas, empates) dos dois.

#### Scenario: Terceiro tenta responder
- **WHEN** um dev logado que não é o desafiado abre o duelo pendente
- **THEN** a página mostra as cartas viradas e nenhum formulário de resposta

#### Scenario: Desafio vencido
- **WHEN** passam 7 dias sem resposta
- **THEN** o duelo aparece como expirado e não aceita resposta

### Requirement: Treino
Um dev logado SHALL poder treinar contra qualquer carta. No treino o oponente joga os seus três maiores stats numa ordem sorteada pelo id do duelo, o resultado sai na hora e MUST NOT entrar no cartel.

#### Scenario: Treino repetido
- **WHEN** o mesmo duelo de treino é recalculado
- **THEN** a mão do oponente e o resultado são os mesmos

### Requirement: Limites
Cada dev SHALL abrir no máximo 20 duelos por dia (UTC). Duelos ficam guardados 30 dias; a lista de cada dev guarda os 30 mais recentes.

#### Scenario: Cota diária
- **WHEN** um dev tenta abrir o 21º duelo no mesmo dia
- **THEN** o duelo não é criado e a tela explica o limite

### Requirement: Replay
O duelo jogado SHALL ter uma página pública `/duel/{id}` que revela as rodadas uma a uma, com a conta de cada valor efetivo, a narração e o placar, e oferece revanche.

#### Scenario: Link compartilhado
- **WHEN** alguém sem login abre o link de um duelo jogado
- **THEN** vê o replay completo

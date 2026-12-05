# battle Specification

## Purpose
Permitir que dois devs se enfrentem numa batalha determinística de seis rodadas, decidida pelos stats dos cards e pela vantagem de tipo, com narração divertida e um link compartilhável.

## Requirements

### Requirement: Rodadas da batalha
A batalha SHALL ter seis rodadas, uma por stat, sempre na ordem PODER, CONSTÂNCIA, VELOCIDADE, SINERGIA, VERSATILIDADE e CARISMA.

#### Scenario: Batalha completa
- **WHEN** a batalha entre dois usuários válidos é calculada
- **THEN** o resultado contém exatamente seis rodadas nessa ordem

### Requirement: Vantagem de tipo
O sistema SHALL aplicar o ciclo Metal → Corporativo → Mobile → Web → Script → Dados → Lambda → Metal, em que cada tipo vence o seguinte. O lado com vantagem MUST ter `valor efetivo = stat × 1,15` em todas as rodadas. Neutro não tem vantagem nem desvantagem.

#### Scenario: Lambda contra Metal
- **WHEN** um dev Lambda com PODER 60 enfrenta um dev Metal
- **THEN** o PODER efetivo do dev Lambda é 69
- **AND** a tela mostra a vantagem de tipo com sua frase de efeito

#### Scenario: Neutro contra Web
- **WHEN** um dev Neutro enfrenta um dev Web
- **THEN** nenhum dos dois recebe multiplicador

### Requirement: Vencedor da rodada
O sistema SHALL dar a rodada ao maior valor efetivo. Quando a diferença absoluta for menor que 1, a rodada MUST empatar e ninguém pontua.

#### Scenario: Rodada empatada
- **WHEN** os valores efetivos de uma rodada são 57,5 e 57
- **THEN** a rodada empata

### Requirement: Vencedor da batalha e desempates
Vence quem ganhar mais rodadas. Em caso de empate, o sistema SHALL desempatar pela soma dos valores efetivos, depois pelo maior XP total, e por fim declarar empate técnico. O campo `decidedBy` MUST indicar o critério usado.

#### Scenario: Empate em rodadas
- **WHEN** cada lado vence três rodadas e a soma efetiva de `a` é maior
- **THEN** `a` vence com `decidedBy = "soma"`

#### Scenario: Empate total
- **WHEN** rodadas, soma e XP empatam
- **THEN** o resultado é empate com `decidedBy = "empate-tecnico"`

### Requirement: Determinismo e simetria
A batalha MUST ser determinística e não usar aleatoriedade: `batalha(a, b)` SHALL ser o espelho exato de `batalha(b, a)`, e os mesmos snapshots SHALL produzir o mesmo resultado e a mesma narração.

#### Scenario: Teste de propriedade
- **WHEN** 1.000 pares de cards gerados são batalhados nas duas ordens
- **THEN** todos os resultados são espelhos exatos

### Requirement: Batalha espelho
O sistema SHALL permitir batalhar um dev contra si mesmo, com resultado de empate e mensagem especial.

#### Scenario: Mesmo login dos dois lados
- **WHEN** `/batalha/octocat/octocat` é acessado
- **THEN** o resultado é empate com a mensagem "Você enfrentou seu maior rival: você mesmo"

### Requirement: Narração
Cada rodada SHALL ter narração escolhida entre 3 variantes por stat e faixa de margem (apertada < 5, clara de 5 a 20, massacre > 20), selecionada por `hash(a, b, rodada) mod 3`. A narração MUST brincar com o resultado, nunca com a pessoa, e o perdedor MUST receber uma frase de consolo.

#### Scenario: Vitória por massacre
- **WHEN** uma rodada é vencida por margem de 30
- **THEN** a narração vem do conjunto "massacre" daquele stat
- **AND** não contém termos depreciativos sobre o perdedor

### Requirement: Página e link compartilhável
O sistema SHALL exibir a batalha em `/batalha/{a}/{b}` (dois segmentos, pois logins podem conter hífen), com os dois cards, a vantagem de tipo, as rodadas reveladas em sequência que podem ser puladas, o placar e os botões Revanche invertida e Compartilhar.

#### Scenario: Link colado em rede social
- **WHEN** o link de uma batalha é colado no Slack, Discord ou X
- **THEN** o preview mostra a imagem Open Graph de 1200×630 com os dois cards e o resultado

### Requirement: API JSON da batalha
O sistema SHALL expor `GET /api/v1/battle?a={a}&b={b}` retornando `BattleResult` com rodadas, valores brutos e efetivos, placar, vencedor, `decidedBy` e `rulesVersion`.

#### Scenario: Um dos lados inexistente
- **WHEN** `b` não existe no GitHub
- **THEN** a resposta é `404` com código `USER_NOT_FOUND` identificando o login

### Requirement: Bloqueio por opt-out
O sistema MUST NOT calcular nem exibir batalhas que envolvam um login com opt-out.

#### Scenario: Oponente com opt-out
- **WHEN** uma batalha contra um login com opt-out é solicitada
- **THEN** a resposta é `403` com código `OPTED_OUT`
- **AND** a página mostra que o dev preferiu ficar fora da coleção

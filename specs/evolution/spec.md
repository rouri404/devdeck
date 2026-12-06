# evolution Specification

## Purpose
Fazer a aparência do card evoluir com a experiência acumulada ao longo dos anos: XP calculado a partir do histórico anual de contribuições, estágios com molduras próprias e uma linha do tempo da evolução.

## Requirements

### Requirement: XP anual
O sistema SHALL calcular, para cada ano civil, `xp(y) = min(commits, 5000) × 1 + PRs × 5 + reviews × 3 + issues × 2 + repositóriosCriados × 10`. O teto de 5.000 commits por ano MUST limitar o ganho com commits automatizados.

#### Scenario: Ano com muitos commits
- **WHEN** um ano tem 8.000 commits e nenhuma outra contribuição
- **THEN** o XP desse ano é 5.000

#### Scenario: Ano típico
- **WHEN** um ano tem 500 commits, 50 PRs, 30 reviews, 10 issues e 3 repositórios criados
- **THEN** o XP desse ano é 890

### Requirement: XP total
O sistema SHALL calcular `XP_total = soma de xp(y) em todos os anos + 100 × Y`, em que Y é o número de anos completos de conta. O ano corrente MUST usar os totais acumulados até a data.

#### Scenario: Bônus de tempo de conta
- **WHEN** a soma do XP anual é 4.000 e a conta tem 5 anos completos
- **THEN** o XP total é 4.500

### Requirement: Estágios de evolução
O sistema SHALL atribuir os estágios Bit (0 XP), Byte (500), Kilobyte (2.500), Megabyte (10.000), Gigabyte (30.000) e Terabyte (75.000), e exibir no card o estágio, o XP e o progresso até o próximo estágio.

#### Scenario: Limiar exato
- **WHEN** o XP total é 2.499 e depois 2.500
- **THEN** o estágio é Byte e depois Kilobyte

#### Scenario: Estágio máximo
- **WHEN** o XP total é 80.000
- **THEN** o estágio é Terabyte e não há progresso para um próximo estágio

### Requirement: Aparência por estágio
Cada estágio SHALL ter moldura e composição próprias: Bit (moldura lisa cinza), Byte (borda na cor da linguagem principal), Kilobyte (moldura metálica e ícone do tipo), Megabyte (moldura entalhada e padrão do tipo), Gigabyte (moldura dourada com circuitos) e Terabyte (full art com aura). O estágio MUST ser independente da raridade.

#### Scenario: Golden images por estágio
- **WHEN** o mesmo card é renderizado em cada um dos seis estágios com a mesma raridade
- **THEN** cada imagem corresponde à golden image do seu estágio
- **AND** o acabamento de raridade é o mesmo em todas

### Requirement: Animação dos estágios altos
Na página web, as trilhas de circuito do estágio Gigabyte e a aura do Terabyte SHALL ser animadas, exceto quando `prefers-reduced-motion` estiver ativo. Nas imagens SVG e PNG, MUST ser estáticas.

#### Scenario: Movimento reduzido
- **WHEN** um card Gigabyte é exibido com `prefers-reduced-motion: reduce`
- **THEN** as trilhas de circuito aparecem sem animação

### Requirement: Linha do tempo
(Fase 2) A rota `/u/{login}/evolution` SHALL exibir, para cada ano desde a criação da conta, o XP do ano, o XP acumulado, o estágio no fim do ano e marcos como "Virou Megabyte em 2019", além de um seletor que mostra o card como estava no fim de cada ano.

#### Scenario: Marco de evolução
- **WHEN** o XP acumulado cruza 10.000 durante 2019
- **THEN** a linha do tempo mostra o marco "Virou Megabyte em 2019" no ano de 2019

#### Scenario: Conta com um ano
- **WHEN** a conta foi criada no ano corrente
- **THEN** a linha do tempo mostra apenas o ano corrente e o estágio atual

### Requirement: API JSON da linha do tempo
(Fase 2) O sistema SHALL expor `GET /api/v1/users/{login}/timeline` com XP anual, XP acumulado, estágio no fim de cada ano e marcos.

#### Scenario: Linha do tempo em JSON
- **WHEN** `GET /api/v1/users/octocat/timeline` é chamado
- **THEN** a resposta contém uma entrada por ano desde a criação da conta

# achievements Specification

## Purpose
Reconhecer marcos da trajetória pública do dev com conquistas em três níveis (bronze, prata e ouro), calculadas de forma conservadora a partir dos dados do GitHub e exibidas no card e na página do dev. Entra na Fase 2.

## Requirements

### Requirement: Cálculo conservador
(Fase 2) As conquistas SHALL ser recalculadas a cada atualização dos snapshots. Dados truncados podem esconder uma conquista, mas MUST NOT gerar uma conquista indevida.

#### Scenario: Dados de commits truncados
- **WHEN** um repositório tem mais de 100 dias de commits no ano e parte dos dias não foi retornada
- **THEN** a Maratona só é concedida se os dias retornados já somarem 100 commits em 7 dias

### Requirement: Contribuição externa
(Fase 2) O sistema SHALL conceder Primeiro PR Aceito (bronze) com pelo menos 1 PR mergeado em repositório de outro dono, exibindo repositório e data do primeiro, e Open Source de Raiz (ouro) com pelo menos 10. PRs em repositórios próprios MUST NOT contar.

#### Scenario: Apenas PRs próprios
- **WHEN** o dev tem 40 PRs mergeados, todos em repositórios próprios
- **THEN** nenhuma das duas conquistas é concedida

#### Scenario: Primeiro PR externo
- **WHEN** o primeiro PR externo mergeado do dev foi em `acme/lib`, em 2017-03-02
- **THEN** Primeiro PR Aceito é concedida com o texto "acme/lib em 02/03/2017"

### Requirement: Maratona
(Fase 2) O sistema SHALL conceder Maratona (ouro) quando houver pelo menos 100 commits em qualquer janela de 7 dias corridos, em UTC, nos últimos 12 meses.

#### Scenario: Exatamente 100 commits
- **WHEN** a maior janela de 7 dias soma 100 commits
- **THEN** a Maratona é concedida

#### Scenario: 99 commits
- **WHEN** a maior janela de 7 dias soma 99 commits
- **THEN** a Maratona não é concedida

### Requirement: Ofensivas
(Fase 2) O sistema SHALL conceder Ofensiva 30 (prata) e Ofensiva 100 (ouro) para 30 e 100 dias consecutivos com contribuição, respectivamente, nos últimos 12 meses do calendário.

#### Scenario: Sequência de 45 dias
- **WHEN** a maior sequência do calendário é de 45 dias
- **THEN** Ofensiva 30 é concedida e Ofensiva 100 não

### Requirement: Estrelas
(Fase 2) O sistema SHALL conceder Estrela Cadente (prata) quando um repositório próprio tiver pelo menos 100 estrelas e Constelação (ouro) quando `S` for pelo menos 1.000.

#### Scenario: Estrelas distribuídas
- **WHEN** o dev tem 1.200 estrelas no total e nenhum repositório com mais de 80
- **THEN** Constelação é concedida e Estrela Cadente não

### Requirement: Codex
(Fase 2) O sistema SHALL conceder Poliglota (prata) com pelo menos 5 espécies de nível 2 ou mais e Colecionismo (prata) com pelo menos 10 espécies descobertas.

#### Scenario: Muitas espécies de nível 1
- **WHEN** o dev tem 10 espécies, todas de nível 1
- **THEN** Colecionismo é concedida e Poliglota não

### Requirement: Atividade anual
(Fase 2) O sistema SHALL conceder Olho Clínico (prata) com pelo menos 100 reviews e Caça-Bugs (bronze) com pelo menos 50 issues abertas, ambos nos últimos 365 dias.

#### Scenario: Revisões no limite
- **WHEN** `REV365` é 100
- **THEN** Olho Clínico é concedida

### Requirement: Trajetória
(Fase 2) O sistema SHALL conceder Hello, World (bronze) com pelo menos 1 repositório próprio, Década no GitHub (ouro) com conta de pelo menos 10 anos completos e Upgrade de Memória (prata) ao atingir o estágio Megabyte.

#### Scenario: Conta com 9 anos e 11 meses
- **WHEN** a conta ainda não completou 10 anos
- **THEN** Década no GitHub não é concedida

### Requirement: Exibição das conquistas
(Fase 2) O card SHALL exibir no máximo 3 conquistas, ordenadas por nível (ouro, prata, bronze) e depois pela ordem do catálogo. A página do dev SHALL exibir todas, com as bloqueadas em silhueta e uma dica de como obtê-las.

#### Scenario: Cinco conquistas obtidas
- **WHEN** o dev tem 2 conquistas de ouro, 2 de prata e 1 de bronze
- **THEN** o card exibe as 2 de ouro e a primeira de prata na ordem do catálogo

### Requirement: Conquistas permanentes
(Fase 3) Conquistas já obtidas SHALL ser persistidas por `githubId` e MUST NOT ser perdidas quando a janela de dados deixar de mostrá-las.

#### Scenario: Maratona antiga
- **WHEN** a Maratona foi obtida há 14 meses e não aparece mais nos últimos 12 meses
- **THEN** a conquista continua exibida, com a data em que foi obtida

### Requirement: API JSON das conquistas
(Fase 2) O sistema SHALL expor `GET /api/v1/users/{login}/badges` com as conquistas obtidas (com data ou detalhe, quando houver) e as bloqueadas, com suas dicas.

#### Scenario: Conquistas em JSON
- **WHEN** `GET /api/v1/users/octocat/badges` é chamado
- **THEN** a resposta lista as 14 conquistas do catálogo, cada uma marcada como obtida ou bloqueada

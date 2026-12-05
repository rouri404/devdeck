# language-codex Specification

## Purpose
Transformar cada linguagem usada pelo dev numa espécie colecionável, com nível baseado na quantidade de repositórios, ficha própria e um catálogo numerado que o dev completa ao longo do tempo.

## Requirements

### Requirement: Repositório que conta para uma linguagem
Um repositório SHALL contar para a linguagem X quando X é sua linguagem primária ou representa pelo menos 20% dos bytes. Forks MUST NOT contar; repositórios arquivados contam.

#### Scenario: Linguagem secundária relevante
- **WHEN** um repositório tem 70% de TypeScript e 25% de CSS
- **THEN** o repositório conta para TypeScript e para CSS

#### Scenario: Linguagem secundária irrelevante
- **WHEN** um repositório tem 92% de Go e 8% de Shell
- **THEN** o repositório conta apenas para Go

### Requirement: Espécies descobertas
Cada linguagem com pelo menos um repositório que conta SHALL ser uma espécie descoberta. `L` MUST ser o número de espécies descobertas, incluindo as não catalogadas.

#### Scenario: Contagem de espécies
- **WHEN** os repositórios do dev contam para Rust, Go, Shell e uma linguagem fora do catálogo
- **THEN** `L` é 4

### Requirement: Nível da espécie
O sistema SHALL calcular `nível = min(6, floor(log2(n)) + 1)`, em que n é o número de repositórios que contam para a linguagem, com os nomes Ovo (1), Filhote (2), Jovem (3), Adulto (4), Ancião (5) e Mítico (6).

#### Scenario: Tabela de níveis
- **WHEN** n vale 1, 2, 3, 4, 8, 16, 32 e 100
- **THEN** os níveis são 1, 2, 2, 3, 4, 5, 6 e 6, respectivamente

### Requirement: Espécies no card
O card SHALL exibir as 3 espécies de maior nível, com desempate por bytes, cada uma com cor e nível.

#### Scenario: Empate de nível
- **WHEN** Go e Shell têm nível 3 e Go tem mais bytes
- **THEN** Go aparece antes de Shell no card

### Requirement: Catálogo de espécies
O sistema SHALL manter `codex-catalog.json` com cerca de 80 linguagens, cada uma com `id` numerado pelo ano de criação da linguagem (#001 a #080), nome no GitHub Linguist, tipo elemental, ano e cor. Linguagens fora do catálogo MUST aparecer como "Espécie não catalogada (#???)".

#### Scenario: Linguagem não catalogada
- **WHEN** o dev tem uma espécie cuja linguagem não está no catálogo
- **THEN** ela aparece como "Espécie não catalogada (#???)"
- **AND** conta em `L`, mas não no progresso do catálogo

### Requirement: Ficha da espécie
(Fase 2) Cada espécie descoberta SHALL ter uma ficha com número, nome, cor, tipo, nível, repositórios, estrelas somadas nesses repositórios, bytes, data em que foi "avistada pela primeira vez" (criação do repositório mais antigo) e participação nos bytes do dev.

#### Scenario: Abrir ficha
- **WHEN** o usuário clica na espécie Rust no Codex
- **THEN** a ficha exibe todos os campos listados com os valores do dev

### Requirement: Tela do Codex
(Fase 2) A rota `/u/{login}/codex` SHALL exibir todas as espécies do catálogo em grade numerada: descobertas em cores, com emblema e nível; não descobertas em silhueta "???". A tela SHALL ter filtro por tipo e progresso "N/80".

#### Scenario: Progresso do catálogo
- **WHEN** o dev descobriu 12 espécies catalogadas e 1 não catalogada
- **THEN** o progresso exibido é "12/80"

#### Scenario: Codex vazio
- **WHEN** o dev não tem nenhuma espécie
- **THEN** a tela mostra todas as silhuetas e uma mensagem convidando a criar o primeiro repositório

### Requirement: Emblema gerado
Cada espécie SHALL ter um emblema geométrico gerado deterministicamente a partir do nome e da cor da linguagem. O sistema MUST NOT usar criaturas ou arte de terceiros.

#### Scenario: Emblema estável
- **WHEN** o emblema de TypeScript é gerado duas vezes
- **THEN** os dois emblemas são idênticos

### Requirement: API JSON do Codex
(Fase 2) O sistema SHALL expor `GET /api/v1/users/{login}/codex` com espécies descobertas, níveis, fichas e progresso do catálogo.

#### Scenario: Codex em JSON
- **WHEN** `GET /api/v1/users/octocat/codex` é chamado
- **THEN** a resposta contém a lista de espécies e o progresso "N/80"

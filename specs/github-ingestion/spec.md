# github-ingestion Specification

## Purpose
Buscar, validar e normalizar os dados públicos de um usuário do GitHub em um snapshot versionado, que é a única fonte de dados de todas as outras capacidades do DevDeck.

## Requirements

### Requirement: Validação e normalização do login
O sistema MUST validar todo username com a expressão `^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$` antes de qualquer chamada externa e SHALL usar o login em minúsculas como chave de cache.

#### Scenario: Login válido com maiúsculas
- **WHEN** um card é solicitado para `Octocat` e depois para `OCTOCAT`
- **THEN** ambas as solicitações usam a mesma chave de cache `octocat`
- **AND** produzem o mesmo card

#### Scenario: Login inválido
- **WHEN** um card é solicitado para `-abc`, `a--b` ou um login com 40 caracteres
- **THEN** a API responde `400` com código `INVALID_LOGIN`
- **AND** nenhuma chamada é feita ao GitHub

### Requirement: Consulta de dados voláteis
O sistema SHALL obter, via API GraphQL do GitHub autenticada com o token do servidor, em uma única consulta: perfil (databaseId, login, nome, avatar, createdAt, seguidores), repositórios próprios que não são fork ordenados por estrelas (até 10 linguagens cada), totais e calendário de contribuições dos últimos 365 dias, totais do ano corrente e o custo da consulta.

#### Scenario: Primeira busca de um usuário
- **WHEN** um usuário válido é solicitado sem snapshot em cache
- **THEN** o sistema grava um snapshot normalizado com `schemaVersion`, `fetchedAt` e `githubId`
- **AND** atualiza o orçamento do GitHub com o `rateLimit` retornado

### Requirement: Limite de paginação de repositórios
O sistema SHALL paginar até 3 páginas de 100 repositórios (300 no total) e MUST marcar o snapshot com `partialData = true` quando houver mais repositórios.

#### Scenario: Usuário com 450 repositórios
- **WHEN** o usuário tem 450 repositórios próprios que não são fork
- **THEN** o snapshot contém os 300 repositórios com mais estrelas
- **AND** `partialData` é `true`

### Requirement: Histórico de contribuições por ano
O sistema SHALL obter os totais de contribuições (commits, PRs, reviews, issues, repositórios criados) de cada ano passado listado em `contributionYears`, com um alias GraphQL por ano. Os anos MUST vir da própria API, nunca da entrada do usuário.

#### Scenario: Conta com contribuições desde 2019
- **WHEN** o histórico de um usuário com contribuições desde 2019 é buscado em 2026
- **THEN** a consulta contém um alias por ano de 2019 a 2025, cada um cobrindo de 1º de janeiro a 31 de dezembro em UTC
- **AND** o resultado é gravado como `HistorySnapshot`

### Requirement: Detecção de organização e de usuário inexistente
O sistema SHALL consultar o tipo do dono (`repositoryOwner.__typename`) na mesma consulta e MUST tratar organizações e logins inexistentes como erros próprios.

#### Scenario: Login de organização
- **WHEN** o login pertence a uma organização
- **THEN** a API responde `422` com código `ORG_NOT_SUPPORTED`

#### Scenario: Login inexistente
- **WHEN** o GitHub não encontra o login
- **THEN** a API responde `404` com código `USER_NOT_FOUND`

### Requirement: Perfil vazio
O sistema SHALL aceitar perfis sem repositórios e sem contribuições como snapshots válidos, sem erro.

#### Scenario: Conta recém-criada
- **WHEN** o usuário existe mas não tem repositórios nem contribuições públicas
- **THEN** o snapshot é gravado com listas vazias e totais zerados
- **AND** o card resultante é marcado com `emptyProfile = true`

### Requirement: Métricas de atividade a partir do calendário
O sistema SHALL calcular `AD365` como o número de dias com pelo menos uma contribuição nos últimos 365 dias e `A90` como a soma das contribuições dos últimos 90 dias, ambos a partir do `contributionCalendar`, em UTC.

#### Scenario: Calendário com atividade esparsa
- **WHEN** o calendário tem 140 dias com contribuições no último ano e 180 contribuições nos últimos 90 dias
- **THEN** `AD365` é 140
- **AND** `A90` é 180

### Requirement: Contagem de estrelas
O sistema SHALL calcular `S` como a soma de `stargazerCount` dos repositórios próprios que não são fork, incluindo os arquivados.

#### Scenario: Repositórios mistos
- **WHEN** o usuário tem um repositório com 100 estrelas, um arquivado com 20 e um fork com 500
- **THEN** `S` é 120

### Requirement: Minimização de dados
O sistema MUST NOT gravar nem exibir e-mail, localização, empresa ou bio do usuário. Somente os campos usados pelas regras de jogo SHALL compor o snapshot.

#### Scenario: Perfil com e-mail público
- **WHEN** o usuário tem e-mail e localização públicos no GitHub
- **THEN** o snapshot não contém esses campos

### Requirement: Proteção do token do GitHub
O token do GitHub MUST existir apenas em variáveis de ambiente do servidor e MUST NOT aparecer em respostas, logs ou no bundle do cliente.

#### Scenario: Varredura do build
- **WHEN** o build de produção é varrido em busca do valor do token
- **THEN** nenhuma ocorrência é encontrada em artefatos do cliente nem em logs

### Requirement: Resiliência a falhas do GitHub
O sistema SHALL limitar a 10 as requisições simultâneas ao GitHub por instância. Em erro transitório ou limite secundário, SHALL repetir no máximo 2 vezes, com backoff exponencial e jitter, respeitando `Retry-After`.

#### Scenario: Limite secundário atingido
- **WHEN** o GitHub responde com `Retry-After: 30`
- **THEN** a nova tentativa ocorre após pelo menos 30 segundos
- **AND** após 2 tentativas sem sucesso, o sistema serve o snapshot em cache, se houver, ou responde `502` com `UPSTREAM_ERROR`

### Requirement: Proibição de pool de tokens
O sistema MUST NOT usar vários tokens em paralelo para contornar o rate limit do GitHub. A capacidade extra SHALL vir de tokens OAuth dos próprios usuários, na Fase 3.

#### Scenario: Orçamento esgotado
- **WHEN** o orçamento do token do servidor se esgota
- **THEN** o sistema entra em modo somente cache em vez de trocar de token

### Requirement: Dados para conquistas
(Fase 2) O sistema SHALL obter, em consulta separada, a quantidade e o primeiro PR mergeado em repositórios de outros donos (busca `is:pr is:merged author:{login} -user:{login}`, ordenada por criação) e os commits por dia dos últimos 12 meses via `commitContributionsByRepository`. A busca MUST usar apenas login já validado.

#### Scenario: Usuário com PRs externos
- **WHEN** os dados de conquistas de um usuário com 12 PRs mergeados em repositórios de terceiros são buscados
- **THEN** o `AchievementsSnapshot` registra `externalMergedPRs = 12`
- **AND** registra a URL, o repositório e a data do primeiro desses PRs

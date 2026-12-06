# dashboard Specification

## Purpose
Dar a quem entrou com o GitHub um painel em `/me` que junta a própria carta, o Codex completo, as batalhas, a evolução por ano e o código do README, mais um deck com cartas de outros devs guardadas para voltar depois.

## Requirements

### Requirement: Acesso
O painel SHALL ficar em `/me`, `/me/codex`, `/me/battles`, `/me/evolution` e `/me/readme`. Sem cookie de sessão, o servidor MUST redirecionar para `/auth/github?next=<caminho>` quando houver login configurado; sem login configurado, a página MUST explicar que o login não está disponível, sem laço de redirecionamento.

#### Scenario: Visitante sem sessão
- **WHEN** alguém sem sessão abre `/me/codex`
- **THEN** recebe 307 para `/auth/github?next=%2Fme%2Fcodex`

### Requirement: Números da carta
A página Carta SHALL mostrar OVR com raridade e tipo, contribuições públicas no ano escolhido (commits, PRs, reviews e issues) com a diferença para o ano anterior, commits nos últimos 365 dias com o stat de velocidade, e XP com quanto falta para o próximo estágio. O ano atual MUST vir da consulta principal; os anteriores, do histórico. Ano sem histórico MUST aparecer como "sem dados", nunca como zero.

#### Scenario: Primeiro ano
- **WHEN** o ano escolhido é o primeiro ano com contribuições
- **THEN** o número aparece sem comparação

#### Scenario: Ano inválido na URL
- **WHEN** `?year=` traz um ano fora da lista ou texto
- **THEN** o painel usa o ano atual

### Requirement: Deck
Quem entrou SHALL poder guardar a carta de outro dev pelo botão "Guardar no deck" na página da carta, e tirar pelo mesmo botão. O deck MUST guardar login, OVR e tipo do momento em que foi salvo, ordenar do mais recente ao mais antigo, ignorar maiúsculas no login, recusar a própria carta e parar em 30 cartas; guardar de novo uma carta que já está lá MUST atualizá-la sem duplicar.

#### Scenario: Deck cheio
- **WHEN** o deck tem 30 cartas e o usuário tenta guardar outra
- **THEN** a carta não entra e o botão explica o limite

### Requirement: Busca e avisos
A barra lateral SHALL ter uma busca de dev que abre com Ctrl+K ou ⌘K, sugere o deck e os rivais recentes e leva a `/u/<login>`; login inválido MUST avisar sem sair da página. O sino da barra de cima SHALL listar até cinco desafios esperando resposta, com o tempo que falta.

### Requirement: Cache
Deck, duelos e cartel SHALL ser lidos pelo cache remoto do Next com as tags `deck:<login>` e `duels:<login>`, invalidadas por `updateTag` nas ações que os alteram.

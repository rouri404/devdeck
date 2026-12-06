# deployment Specification

## Purpose
Rodar o DevDeck na Vercel no plano Hobby com custo zero e o mínimo de chamadas ao GitHub: CDN na frente das imagens e da API, cache compartilhado do Next, Redis para dados quentes e atômicos, e Postgres como fonte de verdade de duelos e usuários e reserva das cartas.

## Requirements

### Requirement: Cabeçalhos de CDN
As respostas públicas MUST separar o tempo do navegador, da CDN da Vercel e de outras CDNs com `Cache-Control`, `Vercel-CDN-Cache-Control` e `CDN-Cache-Control`, e SHALL marcar cada resposta de carta com a tag `card:{login}` em `Vercel-Cache-Tag`.

#### Scenario: Imagem da carta
- **WHEN** `/card/{login}.png` responde com a carta
- **THEN** o navegador guarda por 1 hora e a CDN serve fresca por 6 horas e velha por mais 7 dias
- **AND** a resposta leva `Vercel-Cache-Tag: card:{login}`

#### Scenario: Carta de erro
- **WHEN** a imagem é uma carta de erro
- **THEN** a CDN guarda por no máximo 5 minutos e não serve a versão velha

### Requirement: Cache compartilhado entre instâncias
Snapshots, histórico, listas de duelos, cartel e duelo por id SHALL usar `use cache: remote` com tags `card:{login}`, `duels:{login}` e `duel:{id}`. Criar ou responder um duelo MUST invalidar as tags afetadas na mesma ação.

#### Scenario: Desafio aparece na hora para o desafiado
- **WHEN** @ana desafia @bia
- **THEN** as tags `duels:ana` e `duels:bia` são invalidadas
- **AND** o aviso na barra de @bia mostra o desafio na próxima página

### Requirement: Postgres como fonte de verdade dos duelos
Duelos e usuários MUST ser gravados no Postgres. Concluir um duelo SHALL ser uma atualização condicional que só vale se o duelo estiver pendente e dentro do prazo, sem lock no Redis.

#### Scenario: Duas respostas ao mesmo tempo
- **WHEN** o desafiado envia a resposta duas vezes ao mesmo tempo
- **THEN** só uma conclui o duelo e entra no cartel
- **AND** a outra recebe "Esse duelo já foi jogado"

#### Scenario: Cartel derivado dos duelos
- **WHEN** o cartel de um dev é lido
- **THEN** vitórias, derrotas e empates são contados dos desafios concluídos, sem contador separado

### Requirement: Carta guardada no banco atrás do Redis
Toda carta buscada no GitHub MUST ser gravada no Redis e no Postgres. Quando o Redis não tiver a carta, o Postgres SHALL responder antes do GitHub se ela tiver menos de 6 horas, e SHALL ser a reserva quando o GitHub falhar.

#### Scenario: Redis perdeu a carta
- **WHEN** a carta de @ana não está no Redis e o Postgres tem uma de 2 horas
- **THEN** o GitHub não é consultado e o Redis é reposto

#### Scenario: GitHub limitado
- **WHEN** o GitHub limita as consultas e só o Postgres tem a carta, com 3 semanas
- **THEN** a carta velha é servida

### Requirement: Degradação sem Redis ou banco
Falhas do Redis MUST NOT impedir cartas nem duelos: a cota diária SHALL ficar liberada e a existência de duelos SHALL ser conferida no banco. Falhas do Postgres MUST NOT impedir cartas.

#### Scenario: Redis fora do ar ao criar um duelo
- **WHEN** o Redis não responde e @ana cria um desafio
- **THEN** o duelo é criado

### Requirement: Migração no build
O esquema do banco MUST ser idempotente e SHALL ser aplicado por `pnpm db:migrate` antes de cada build na Vercel. Sem `DATABASE_URL`, a migração SHALL ser pulada sem erro.

#### Scenario: Primeiro deploy
- **WHEN** o projeto é publicado pela primeira vez com o Neon instalado
- **THEN** as tabelas `users`, `cards`, `card_histories` e `duels` são criadas antes do build

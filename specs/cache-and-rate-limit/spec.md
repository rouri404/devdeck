# cache-and-rate-limit Specification

## Purpose
Manter o DevDeck rápido e barato sem estourar o rate limit do GitHub: cache em camadas (CDN e Redis), deduplicação de buscas, orçamento de chamadas com degradação controlada e limites de uso por IP.

## Requirements

### Requirement: Frescor do snapshot
O sistema SHALL considerar um snapshot fresco por 6 horas e servi-lo como velho entre 6 horas e 7 dias, agendando uma atualização em segundo plano. Snapshots com mais de 7 dias MUST expirar.

#### Scenario: Snapshot fresco
- **WHEN** um card é solicitado e o snapshot tem 2 horas
- **THEN** o card é gerado a partir do snapshot sem chamada ao GitHub

#### Scenario: Snapshot velho
- **WHEN** um card é solicitado e o snapshot tem 3 dias
- **THEN** o card é servido imediatamente com `X-DevDeck-Cache: STALE`
- **AND** uma atualização do snapshot é agendada em segundo plano

### Requirement: Cache do histórico por ano
O sistema SHALL manter o histórico de anos passados em cache por 30 dias, separado do snapshot volátil.

#### Scenario: Atualização do snapshot volátil
- **WHEN** o snapshot volátil é atualizado e o histórico tem 10 dias
- **THEN** os anos passados não são buscados novamente no GitHub

### Requirement: Derivação a cada requisição
O card, a batalha e os demais modelos derivados MUST ser calculados a cada requisição a partir dos snapshots e MUST NOT ser persistidos. Uma mudança de `RULES_VERSION` SHALL valer sem buscar dados novamente.

#### Scenario: Nova versão de regras
- **WHEN** `RULES_VERSION` muda de `rules@2026.1` para `rules@2026.2`
- **THEN** o próximo card gerado usa as novas fórmulas com o snapshot existente
- **AND** nenhuma chamada extra ao GitHub é feita

### Requirement: Deduplicação de buscas simultâneas
O sistema SHALL adquirir um lock por login (`SET lock:{login} NX EX 30`) antes de buscar no GitHub. Requisições que não obtêm o lock SHALL aguardar o snapshot por até 5 segundos.

#### Scenario: Cinquenta acessos simultâneos
- **WHEN** 50 requisições simultâneas pedem o mesmo login sem cache
- **THEN** no máximo uma consulta de dados voláteis é enviada ao GitHub
- **AND** todas as requisições recebem o mesmo card

### Requirement: Cache negativo
O sistema SHALL guardar por 1 hora os resultados de login inexistente e de organização, sem consultar o GitHub novamente nesse período.

#### Scenario: Login inexistente repetido
- **WHEN** um login inexistente é solicitado duas vezes em 10 minutos
- **THEN** apenas a primeira solicitação consulta o GitHub

### Requirement: Orçamento do GitHub e degradação
O sistema SHALL registrar `remaining` e `resetAt` de cada resposta e operar em três modos: normal (acima de 30%), econômico (de 10% a 30%: frescor de 24 h, sem consultas de conquistas, sem atualização forçada) e somente cache (abaixo de 10%).

#### Scenario: Modo econômico
- **WHEN** o orçamento restante está em 20%
- **THEN** snapshots com até 24 horas são considerados frescos
- **AND** a atualização forçada responde `503` com `Retry-After`

#### Scenario: Modo somente cache com snapshot existente
- **WHEN** o orçamento está em 5% e o login tem snapshot com 3 dias
- **THEN** o card é servido com `X-DevDeck-Cache: STALE`

#### Scenario: Modo somente cache sem snapshot
- **WHEN** o orçamento está em 5% e o login não tem snapshot
- **THEN** a API JSON responde `503` com código `UPSTREAM_BUDGET_EXHAUSTED` e `Retry-After` até `resetAt`
- **AND** o endpoint de imagem responde com o card "na fila"

### Requirement: Limite de uso por IP
O sistema SHALL limitar cada IP a 30 gerações com cache frio por minuto. Respostas servidas do cache MUST NOT contar para o limite.

#### Scenario: Limite excedido
- **WHEN** um IP solicita o 31º login sem cache no mesmo minuto
- **THEN** a API responde `429` com código `RATE_LIMITED` e `Retry-After`

### Requirement: Atualização forçada
O sistema SHALL oferecer `POST /api/v1/users/{login}/refresh`, que responde `202` e agenda nova busca, com intervalo mínimo de 10 minutos por login. Após a atualização, o cache de CDN do login MUST ser invalidado pela tag `card:{login}`.

#### Scenario: Atualização dentro do intervalo mínimo
- **WHEN** o mesmo login é atualizado duas vezes em 5 minutos
- **THEN** a segunda chamada responde `429` com `Retry-After`

### Requirement: Cabeçalhos de cache HTTP
O sistema SHALL enviar `Cache-Control: public, max-age=14400, s-maxage=21600, stale-while-revalidate=86400` em imagens de card bem-sucedidas, `public, max-age=300` em imagens de erro e `public, s-maxage=3600, stale-while-revalidate=21600` no JSON do card, além de `ETag` derivado de snapshot, `RULES_VERSION` e parâmetros.

#### Scenario: Imagem de card com sucesso
- **WHEN** `/card/octocat.png` é servido com sucesso
- **THEN** a resposta contém o `Cache-Control` de imagens bem-sucedidas, um `ETag` e a tag de cache `card:octocat`

### Requirement: Normalização de parâmetros
O sistema MUST rejeitar parâmetros de query desconhecidos ou com valores fora da lista permitida e SHALL normalizar os válidos (ordem e valores padrão) antes de compor chaves de cache.

#### Scenario: Parâmetro desconhecido
- **WHEN** `/card/octocat.svg?foo=1` é solicitado
- **THEN** a resposta é `400` com código `INVALID_PARAM`

#### Scenario: Valores padrão explícitos
- **WHEN** `/card/octocat.svg` e `/card/octocat.svg?theme=dark&lang=pt` são solicitados
- **THEN** ambos compartilham a mesma entrada de cache

### Requirement: Metas de latência
O sistema SHALL atender, no p95, em menos de 100 ms com acerto de CDN, em menos de 800 ms com acerto no Redis (incluindo a renderização) e em menos de 4 s com cache frio.

#### Scenario: Teste de carga com cache frio
- **WHEN** 100 logins distintos sem cache são solicitados num teste de carga
- **THEN** o p95 de latência fica abaixo de 4 segundos

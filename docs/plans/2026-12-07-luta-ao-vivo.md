# Luta ao vivo — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lutas de cartas em tempo real entre dois devs logados (por link de mesa) e treino ao vivo contra o computador, com revelação simultânea decidida pelo servidor.

**Architecture:** Regras puras em `src/lib/rules/match.ts` e máquina de estados pura em `src/lib/match/engine.ts` (tudo recebe `now`). Um serviço carrega o estado do Redis sob trava curta, aplica a ação, salva, grava o fim no Postgres e chama um `Notifier`. O navegador busca o próprio estado por API; com `ABLY_API_KEY` ele recebe avisos pelo SSE do Ably, sem chave ele consulta a cada segundo.

**Tech Stack:** Next.js 16 (App Router, route handlers), Upstash Redis REST (`Kv`), Neon Postgres (`pg`), Ably REST + SSE (sem SDK), Vitest, Playwright.

**Spec:** `docs/plans/2026-12-07-luta-ao-vivo-design.md`

## Global Constraints

- Ler `node_modules/next/dist/docs` antes de usar API do Next (AGENTS.md).
- Elementos `teste`, `bug`, `deploy`. Ciclo: teste vence bug, bug vence deploy, deploy vence teste.
- Mão de 5 cartas; números de 2 a 12; rodada de 15 s; abandono após 30 s sem sinal com a luta em andamento.
- Vitória: três cartas guardadas de elementos diferentes, ou três do mesmo elemento em linguagens diferentes. Baralhos e mãos vazios sem vencedor: empate.
- Mesa de desafio aberta só enquanto o criador mandou sinal nos últimos 15 s; expira em 10 min; ninguém aceita a própria mesa.
- Cota diária de 20 (`DAILY_QUOTA` existente, mesma chave `quota:{login}:{dia}`) vale para mesas e treinos criados.
- Treino gravado com `mode = 'treino'`, fora do cartel. Partida abandonada pelos dois expira sem linha no Postgres.
- O servidor nunca envia a mão do oponente nem a carta jogada por ele antes da revelação. Eventos do Ably não trazem estado.
- Rotas em inglês. Textos de interface em português, secos, sem exclamação fora da narração.
- Visual da mesa atual (`src/components/battle/Table.tsx`, `GlyphField.tsx`, `fx.ts`), cantos arredondados, dourado só para lendária e vencedor.
- Commits só com a linha de assunto, sem corpo nem trailers. Sem push, sem deploy.

## Review Focus

1. Duas jogadas simultâneas na mesma rodada (os dois clicam no mesmo instante): a rodada resolve uma vez só, nenhuma carta some. → teste de concorrência na Task 3.
2. Jogador recarrega a página no meio da luta: volta ao mesmo estado, com a mesma mão. → teste de `viewFor` estável na Task 2 e e2e de recarregar na Task 6.
3. Jogada atrasada chega depois do prazo: o servidor já jogou carta aleatória; a jogada atrasada é recusada sem erro 500. → teste na Task 2.
4. Inspecionar a resposta da API antes da revelação: a carta do oponente não aparece. → teste de `viewFor` na Task 2 e verificação do JSON na Task 6.
5. Dev com uma só linguagem ou perfil vazio: o baralho ainda tem 15 cartas e cada elemento tem 3 linguagens. → teste na Task 1.

---

### Task 1: Regras da luta (baralho, rodada, vitória)

**Files:**
- Create: `src/lib/rules/match.ts`
- Test: `tests/rules/match.test.ts`

**Interfaces:**
- Consumes: `CardModel`, `CodexEntry` de `src/lib/types.ts`; `fnv1a` de `src/lib/rules/serial.ts`.
- Produces:
  - `type Element = "teste" | "bug" | "deploy"`
  - `interface LiveCard { id: string; element: Element; value: number; lang: string; color: string }`
  - `const ELEMENT_BEATS: Record<Element, Element>` = `{ teste: "bug", bug: "deploy", deploy: "teste" }`
  - `buildDeck(card: CardModel): LiveCard[]` — 15 cartas, 5 por elemento, ids `"{elemento}-{i}"`.
  - `shuffle<T>(items: T[], seed: string): T[]` — determinístico (mulberry32 semeado com `fnv1a(seed)`).
  - `resolveRound(a: LiveCard, b: LiveCard): "a" | "b" | "empate"`
  - `hasWon(kept: LiveCard[]): boolean`

- [ ] **Step 1: Write the failing tests** em `tests/rules/match.test.ts`:
  - `buildDeck` devolve 15 cartas, 5 por elemento, valores inteiros entre 2 e 12, e é igual em duas chamadas com a mesma carta.
  - Stats: `teste` usa a média de `constancia` e `sinergia`, `bug` a de `velocidade` e `versatilidade`, `deploy` a de `poder` e `carisma`. Base `2 + round(media / 99 * 8)`, as 5 cartas recebem base + `[-2, -1, 0, 1, 2]` limitado a 2..12. Testar com stats todos 99 (cartas 8..12) e todos 0 (cartas 2,2,2,3,4).
  - Linguagens: as 3+ primeiras do Codex por `level` e depois `repos`; com menos de 3, completar com `"neutro-1"`, `"neutro-2"`, `"neutro-3"` (cor `#8a8578`). Teste com Codex vazio e com 1 linguagem: em cada elemento há pelo menos 3 `lang` diferentes.
  - `shuffle` com a mesma semente dá a mesma ordem; com outra semente, outra ordem; não perde item.
  - `resolveRound`: teste×bug → "a"; bug×teste → "b"; deploy×teste → "a"; teste 3 × teste 9 → "b"; bug 7 × bug 7 → "empate".
  - `hasWon`: [teste, bug, deploy] → true; [teste/js, teste/py, teste/go] → true; [teste/js, teste/js, teste/py] → false; duas cartas → false.

- [ ] **Step 2: Run** `pnpm -s vitest run tests/rules/match.test.ts` — FAIL (módulo inexistente).
- [ ] **Step 3: Implement** as funções acima em `src/lib/rules/match.ts`. Linguagem da carta `j` (0..4) de cada elemento: `langs[(j + offsetDoElemento) % langs.length]`, com `offsetDoElemento` 0, 1, 2.
- [ ] **Step 4: Run** o mesmo comando — PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: regras da luta ao vivo"`

### Task 2: Máquina de estados da partida

**Files:**
- Create: `src/lib/match/engine.ts`
- Test: `tests/match/engine.test.ts`

**Interfaces:**
- Consumes: Task 1; `CardModel`.
- Produces (tempos em ms, `now` sempre parâmetro):
  - Constantes: `ROUND_MS = 15_000`, `ABANDON_MS = 30_000`, `COUNTDOWN_MS = 3_000`, `HOST_WINDOW_MS = 15_000`, `TABLE_MS = 600_000`, `HAND_SIZE = 5`.
  - `interface Seat { login: string; card: CardModel; deck: LiveCard[]; hand: LiveCard[]; kept: LiveCard[]; played: LiveCard | null; lastSeen: number }`
  - `interface RoundLog { a: LiveCard; b: LiveCard; winner: "a" | "b" | "empate"; auto: { a: boolean; b: boolean } }`
  - `interface MatchState { id: string; mode: "desafio" | "treino"; status: "aberta" | "contagem" | "jogando" | "fim" | "expirada"; createdAt: number; a: Seat; b: Seat | null; startsAt: number | null; roundEndsAt: number | null; rounds: RoundLog[]; winner: "a" | "b" | "empate" | null; endedBy: "combo" | "baralho" | "wo" | null; version: number }`
  - `openTable(id: string, host: CardModel, now: number): MatchState`
  - `startTraining(id: string, player: CardModel, bot: CardModel, now: number): MatchState` — já em `"contagem"`; o lado `b` é o computador.
  - `join(s: MatchState, guest: CardModel, now: number): MatchState | "FECHADA" | "PROPRIA" | "CHEIA"`
  - `play(s: MatchState, login: string, cardId: string, now: number): MatchState | "FORA" | "NAO_E_JOGADOR" | "CARTA" | "JA_JOGOU"`
  - `ping(s: MatchState, login: string, now: number): MatchState`
  - `tick(s: MatchState, now: number): MatchState` — aplica prazos: contagem → jogando, prazo da rodada (carta aleatória com semente `"{id}:{rodada}:{lado}"`), abandono (W.O.), mesa sem sinal do criador há mais de `HOST_WINDOW_MS` ou mais velha que `TABLE_MS` → `"expirada"`.
  - `botPick(s: MatchState): string` — o computador escolhe sem ver a carta do jogador: a carta de maior valor do elemento que ainda falta para fechar a combinação dele; senão, a de maior valor.
  - `interface MatchView` e `viewFor(s: MatchState, login: string | null): MatchView` — inclui a própria mão, número de cartas na mão/baralho do oponente, cartas guardadas dos dois, rodadas resolvidas, `youPlayed`, `theyPlayed: boolean` (sem a carta), prazos, status, vencedor, `version`.

- [ ] **Step 1: Write the failing tests** cobrindo:
  - Mesa: `openTable` → `"aberta"`; `join` pelo próprio criador → `"PROPRIA"`; `join` com criador sem sinal há 16 s → `"FECHADA"`; `join` válido → `"contagem"` com `startsAt = now + COUNTDOWN_MS`, cada lado com 5 cartas na mão e 10 no baralho, baralho embaralhado com semente `"{id}:{login}"`.
  - `tick` depois de `startsAt` → `"jogando"` com `roundEndsAt = startsAt + ROUND_MS`.
  - `play` antes de começar → `"FORA"`; carta fora da mão → `"CARTA"`; segunda jogada na mesma rodada → `"JA_JOGOU"`.
  - Os dois jogam → rodada resolvida, vencedor guarda a carta vencedora, cada mão repõe 1 do baralho, `roundEndsAt` avança, `version` sobe.
  - Prazo: só `a` jogou e `tick(now = roundEndsAt + 1)` → `b` joga carta aleatória, `auto.b = true`, e uma `play` atrasada de `b` com o `now` antigo da rodada já resolvida devolve `"JA_JOGOU"` ou `"CARTA"`, nunca lança.
  - Vitória por combinação → `status "fim"`, `endedBy "combo"`; baralhos e mãos vazios → `"empate"`, `endedBy "baralho"`.
  - Abandono: `b.lastSeen` há 31 s com status `"jogando"` → `a` vence por `"wo"`; durante `"contagem"` não conta.
  - Treino: `play` do jogador resolve a rodada na hora com `botPick`.
  - `viewFor(s, "a")` antes da revelação não contém a carta jogada por `b` nem a mão de `b` (checar `JSON.stringify` sem os ids das cartas de `b`); duas chamadas iguais dão o mesmo objeto; `viewFor(s, null)` não traz mão nenhuma.
- [ ] **Step 2: Run** `pnpm -s vitest run tests/match/engine.test.ts` — FAIL.
- [ ] **Step 3: Implement** em `src/lib/match/engine.ts`. Funções puras: devolvem cópia nova, nunca mudam a entrada.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: máquina de estados da luta ao vivo"`

### Task 3: Armazenamento, serviço e Postgres

**Files:**
- Create: `src/lib/match/store.ts`, `src/lib/match/service.ts`, `src/lib/match/repo.ts`, `src/lib/match/deps.ts`
- Modify: `db/schema.sql` (tabela `matches`), `src/lib/duel/service.ts:130` (`getRecord` soma as lutas)
- Test: `tests/match/service.test.ts`, `tests/match/repo.test.ts`

**Interfaces:**
- Consumes: Task 2; `Kv` (`setnx`, `get`, `set`, `del`, `incr`) de `src/lib/store/kv.ts`; `db()` de `src/lib/store/db.ts`; `loadCard` de `src/lib/card/data.ts`; `DAILY_QUOTA` e a chave de cota de `src/lib/duel/service.ts`.
- Produces:
  - `interface Notifier { changed(id: string, version: number): Promise<void> }` e `const silentNotifier: Notifier`.
  - `interface MatchRepo { insert(s: MatchState): Promise<void>; record(login: string): Promise<{ v: number; d: number; e: number }>; recent(login: string, count: number): Promise<MatchSummary[]> }` com `memoryMatchRepo()` e `pgMatchRepo(pool)`; `MatchSummary = { id; mode; a; b; winner; finishedAt }`.
  - `type MatchDeps = { kv: Kv; repo: MatchRepo; notifier: Notifier; now: () => number }`
  - Serviço, todos devolvendo `{ ok: true; view: MatchView } | { ok: false; error: MatchError }`, com `MatchError = "QUOTA" | "NOT_FOUND" | "FECHADA" | "PROPRIA" | "CHEIA" | "FORA" | "NAO_E_JOGADOR" | "CARTA" | "JA_JOGOU" | "OCUPADO"`:
    - `createTable(deps, host: CardModel)` e `createTraining(deps, player: CardModel, bot: CardModel)` — contam a cota.
    - `joinMatch(deps, id, guest: CardModel)`, `playCard(deps, id, login, cardId)`, `pingMatch(deps, id, login)`, `readMatch(deps, id, login | null)`.
- Regras do serviço:
  - Estado em `match:{id}` com TTL de 3600 s; trava `match-lock:{id}` por `setnx` com TTL de 5 s, até 10 tentativas de 50 ms, senão `"OCUPADO"`; a trava sai no `finally`.
  - Toda ação faz `tick` antes; se a `version` mudou, salva e chama `notifier.changed`.
  - Quando o status vira `"fim"`, grava uma vez no Postgres (`insert ... on conflict do nothing`). `"expirada"` não grava.
  - `readMatch` também aplica `tick` (o modo de consulta resolve prazos por ele) e só salva quando muda.
  - `getRecord` em `src/lib/duel/service.ts` soma `matchRepo.record(login)` ao resultado dos duelos.
- Tabela:
  ```sql
  create table if not exists matches (
    id text primary key,
    mode text not null check (mode in ('desafio', 'treino')),
    a text not null,
    b text not null,
    winner text check (winner in ('a', 'b', 'empate')),
    ended_by text not null,
    created_at timestamptz not null,
    finished_at timestamptz not null,
    data jsonb not null
  );
  create index if not exists matches_a_idx on matches (a, finished_at desc);
  create index if not exists matches_b_idx on matches (b, finished_at desc);
  ```

- [ ] **Step 1: Write the failing tests** (`memoryKv` e `memoryMatchRepo`, `now` controlado):
  - Cota: a 21ª mesa do dia devolve `"QUOTA"`.
  - Concorrência: `Promise.all([playCard(a), playCard(b)])` na mesma rodada → uma rodada resolvida, `rounds.length === 1`, mãos com 5 cartas cada, nenhum id duplicado ou perdido entre mão, baralho e guardadas.
  - Trava presa (outra chave `match-lock` ativa) → `"OCUPADO"` sem mudar o estado.
  - Fim grava uma linha; uma segunda leitura depois do fim não grava outra; `"expirada"` não grava.
  - `notifier.changed` chamado com a nova `version` a cada mudança e nunca numa leitura sem mudança.
  - `tests/match/repo.test.ts` com `TEST_DATABASE_URL` (mesmo padrão de `tests/duel/repo.test.ts`): `record` conta vitória, derrota e empate de `desafio` e ignora `treino`; `recent` em ordem decrescente.
  - `getRecord` soma duelos e lutas.
- [ ] **Step 2: Run** `TEST_DATABASE_URL=postgres://devdeck:devdeck@127.0.0.1:54329/devdeck_test pnpm -s vitest run tests/match` — FAIL.
- [ ] **Step 3: Implement** store, serviço, repo, `matchDeps()` (Postgres quando houver `db()`, memória senão; notificador da Task 4 quando houver chave, `silentNotifier` senão) e a tabela.
- [ ] **Step 4: Run** o mesmo comando e `pnpm -s vitest run` inteiro — PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: serviço e armazenamento da luta ao vivo"`

### Task 4: Ably (avisos e token)

**Files:**
- Create: `src/lib/match/ably.ts`, `src/app/api/v1/realtime/token/route.ts`
- Modify: `src/lib/match/deps.ts`, `.env.example` (`ABLY_API_KEY=`)
- Test: `tests/match/ably.test.ts`

**Interfaces:**
- Consumes: `Notifier` (Task 3), `currentUser()` de `src/lib/auth/current.ts`.
- Produces:
  - `ablyNotifier(apiKey: string, fetcher?: typeof fetch): Notifier` — `POST https://rest.ably.io/channels/devdeck:match:{id}/messages` com autenticação básica da chave, corpo `{ name: "changed", data: { version } }`. Erro de rede não derruba a jogada (só registra).
  - `ablyToken(apiKey: string, login: string, matchId: string, fetcher?): Promise<{ token: string; expires: number }>` — `POST https://rest.ably.io/keys/{keyName}/requestToken` com `capability` `{"devdeck:match:{id}":["subscribe"]}`, `clientId = login`, `ttl` de 3600000.
  - `GET /api/v1/realtime/token?match={id}` — 401 sem login, 403 se o usuário não for jogador da partida, 404 se a chave não existir; responde `{ token, expires }` com `Cache-Control: no-store`.
- O navegador assina por `new EventSource("https://realtime.ably.io/sse?v=1.2&channels=devdeck:match:{id}&accessToken={token}")`.

- [ ] **Step 1: Write the failing tests** com `fetch` falso: URL, método, cabeçalho de autenticação e corpo do aviso; corpo do pedido de token com a capacidade só de leitura do canal da partida; aviso com `fetch` falhando não lança.
- [ ] **Step 2: Run** `pnpm -s vitest run tests/match/ably.test.ts` — FAIL.
- [ ] **Step 3: Implement** `ably.ts`, a rota e o uso em `matchDeps()` quando `process.env.ABLY_API_KEY` existir.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: avisos da luta pelo Ably"`

### Task 5: API da partida

**Files:**
- Create: `src/app/api/v1/matches/route.ts` (POST), `src/app/api/v1/matches/[id]/route.ts` (GET), `src/app/api/v1/matches/[id]/join/route.ts`, `.../play/route.ts`, `.../ping/route.ts` (POST)
- Test: `tests/match/api-errors.test.ts`

**Interfaces:**
- Consumes: Task 3 (serviço), `currentUser()`, `loadCard()`.
- Produces:
  - `POST /api/v1/matches` com corpo `{ mode: "desafio" }` ou `{ mode: "treino", opponent: "login" }` → `{ id }`.
  - `GET /api/v1/matches/{id}` → `MatchView` (sem login também, para a tela "Entre para lutar").
  - `POST .../join`, `POST .../play` com `{ card: "teste-2" }`, `POST .../ping` → `MatchView`.
  - Todas com `Cache-Control: no-store` e erros no formato da API (`{ error: { code, message } }`) via um mapa `matchError(code)` em `src/lib/api/match-errors.ts`: `QUOTA` 429 "Limite de 20 lutas por dia", `NOT_FOUND` 404 "Luta não encontrada", `FECHADA` 409 "Mesa fechada", `PROPRIA` 409 "A mesa é sua", `CHEIA` 409 "Mesa cheia", `FORA` 409 "Fora da vez", `NAO_E_JOGADOR` 403 "Você não está nessa luta", `CARTA` 400 "Carta inválida", `JA_JOGOU` 409 "Você já jogou nesta rodada", `OCUPADO` 503 "Tente de novo"; sem login 401 "Entre para lutar".

- [ ] **Step 1: Write the failing test** do mapa de erros (status e mensagem de cada código).
- [ ] **Step 2: Run** `pnpm -s vitest run tests/match/api-errors.test.ts` — FAIL.
- [ ] **Step 3: Implement** o mapa e as rotas.
- [ ] **Step 4: Run** — PASS; `pnpm -s typecheck`.
- [ ] **Step 5: Commit** `git commit -m "feat: API da luta ao vivo"`

### Task 6: Tela da luta e entradas no site

**Files:**
- Create: `src/app/match/[id]/page.tsx`, `src/components/match/LiveTable.tsx`, `src/components/match/useMatch.ts`, `src/components/match/LiveCardView.tsx`, `src/styles/match.css`
- Modify: `src/app/battle/page.tsx` (troca "Novo duelo" por "Criar mesa" e "Treinar contra @login"; lista "Últimas lutas"), `src/app/battle/[a]/[b]/page.tsx` e `src/components/card/Deal.tsx` (o botão de desafio vira "Treinar contra @login" e "Criar mesa"), `src/app/globals.css` ou o índice de estilos (importar `match.css`)
- Test: `e2e/match.spec.ts`

**Interfaces:**
- Consumes: Tasks 3 a 5.
- Produces: página `/match/{id}`.
  - `useMatch(id)`: busca `GET /api/v1/matches/{id}`; com token do Ably assina o SSE e busca de novo a cada aviso; sem token, consulta a cada 1000 ms. Manda `ping` a cada 10 s e quando o relógio da rodada chega a zero. Para tudo com a aba escondida, menos o `ping`.
  - Estados da tela: mesa aberta (link para copiar, "Esperando oponente"), visitante sem login ("Entre para lutar"), convidado logado ("Aceitar luta"), mesa fechada, contagem, rodada (mão de 5 cartas, relógio de 15 s, carta do oponente virada até a revelação), revelação (as duas viram juntas, onda no campo de caracteres, narração), fim (vencedor em dourado, "Revanche" cria nova mesa, "Voltar às batalhas").
  - A mão funciona com teclado (setas e Enter) e com toque; "reduzir movimento" troca as animações por troca direta.
- Duelos por escrito: tirar só o formulário de criação; responder pendentes e ver concluídos continua.

- [ ] **Step 1: Write the failing e2e** em `e2e/match.spec.ts`, com dois contextos logados por `/auth/dev?login=...&next=...`:
  - Criar mesa, o segundo abre o link e aceita, os dois veem a contagem e a mão de 5 cartas.
  - Os dois jogam até o fim (cada um clica na primeira carta da mão a cada rodada); termina com vencedor ou empate e a mesma conclusão nos dois navegadores.
  - Recarregar no meio da luta mantém a mesma mão.
  - O JSON de `GET /api/v1/matches/{id}` do jogador A, depois que só B jogou, não contém o id da carta de B.
  - O criador fecha a aba; depois de 16 s o link mostra "Mesa fechada".
  - Treino contra `octocat` começa sem segundo jogador e termina.
  - 390 px sem rolagem lateral.
- [ ] **Step 2: Run** `pnpm -s exec playwright test e2e/match.spec.ts` — FAIL.
- [ ] **Step 3: Implement** a página, os componentes, os estilos e as trocas no hub, na simulação e na página da carta.
- [ ] **Step 4: Run** `pnpm -s exec playwright test` inteiro, `pnpm -s typecheck`, `pnpm -s lint`, vitest — PASS. Capturas em 1440×900 e 390×844 de cada estado, olhadas antes de seguir.
- [ ] **Step 5: Commit** `git commit -m "feat: tela da luta ao vivo"`

### Task 7: Spec e documentação

**Files:**
- Create: `specs/live-match/spec.md` (formato OpenSpec, como `specs/duel/spec.md`)
- Modify: `specs/duel/spec.md` (criação de duelos por escrito encerrada), `docs/SPEC.md` (rotas e telas), `docs/ARCHITECTURE.md` (Ably, chaves `match:*`, tabela `matches`), `README.md` (variável `ABLY_API_KEY`)

- [ ] **Step 1:** Escrever os requisitos com cenários QUANDO/ENTÃO cobrindo as regras da Global Constraints.
- [ ] **Step 2:** Rodar o verificador de formato usado antes em `specs/` e corrigir.
- [ ] **Step 3: Commit** `git commit -m "docs: spec da luta ao vivo"`

# Fase 0, fundação: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ter o repositório do devdeck de pé, com o motor de regras completo e testado e o cliente do GitHub (Q1 e Q2) com o normalizador. O resultado final é que `pnpm card <login>` imprime o `CardModel` de um perfil real no terminal.

**Architecture:** Next.js (App Router) com TypeScript na raiz do repositório, mas nesta fase quase todo o código vive em `src/lib`. Ali ficam funções puras de regras (`src/lib/rules/*`, sem I/O) e um cliente GraphQL fino (`src/lib/github/*`) que devolve o `GithubSnapshot` normalizado de §7.2. O card é sempre derivado do snapshot por `buildCard`. A CLI em `scripts/card.ts` junta as duas partes.

**Tech Stack:** Node 24, pnpm, Next.js (estável mais recente via `create-next-app@latest`), TypeScript strict, Vitest, tsx (CLI), `@octokit/graphql`.

**Spec:** `docs/SPEC.md` (§4 regras, §6.5 consultas, §7.2 tipos, §12 Fase 0) e `specs/*/spec.md` (cenários). Leia os dois.

## Global Constraints

- `RULES_VERSION = "rules@2026.1"`, exportado de `src/lib/rules/version.ts` e gravado em todo `CardModel` e `BattleResult`.
- Regras são funções puras: sem `Date.now()`, sem `fetch` e sem leitura de arquivo dentro de `src/lib/rules`. O "agora" sempre entra como parâmetro `now: Date`.
- Login válido: `^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$`, validado antes de qualquer chamada externa. A chave interna é o login em minúsculas.
- Dias e janelas em UTC. AD365 é contado nos 365 dias que terminam hoje, inclusive. A90 é somado nos 90 dias que terminam hoje, inclusive.
- O snapshot MUST NOT conter e-mail, localização, empresa ou bio.
- O token do GitHub vem só de `process.env.GITHUB_TOKEN` e MUST NOT aparecer em mensagens de erro, logs ou saída da CLI.
- No máximo 3 páginas de 100 repositórios. Acima disso, `partialData = true`.
- Repetir no máximo 2 vezes em erro transitório (HTTP 5xx, 502/503/504, limite secundário), com backoff exponencial e jitter, respeitando `Retry-After`.
- Sem termos, marcas ou arte de terceiros (P-10). O produto se chama devdeck. As espécies são "Codex", nunca "Pokédex".
- Narração da batalha em pt-BR, brinca com o resultado e nunca com a pessoa. O perdedor sempre recebe uma frase de consolo.
- Valores de stats, OVR e raridade seguem exatamente §4.2 a §4.4 do `docs/SPEC.md`, incluindo o exemplo trabalhado.

## Review Focus

1. **Login com maiúsculas, `@` na frente ou espaços** (`"  @Exemplo-Dev "`). Espera-se que seja normalizado para `exemplo-dev` antes de validar. Já `exemplo--dev`, `-x`, `x-` e logins com 40 caracteres são recusados sem chamar a rede. Testes na Task 5.
2. **Repositório sem linguagem** (`primaryLanguage: null`, `languages.totalSize: 0`, comum em repositórios de docs). Não pode quebrar a contagem nem dividir por zero, e esse repositório não conta para nenhuma espécie. Testes na Task 3.
3. **Calendário com dias fora da janela.** O `contributionCalendar` vem em semanas completas, então pode trazer dias antes de `from` ou depois de hoje. Esses dias não entram em AD365 nem em A90, e a virada de dia é em UTC. Testes na Task 2.
4. **Paginação de repositórios:** parar em 3 páginas com `partialData = true`, e parar antes quando `hasNextPage = false`. Uma conta com 0 repositórios é válida e gera `emptyProfile = true`. Testes na Task 6.
5. **Erros do GitHub:**
   - dono que é organização → `ORG_NOT_SUPPORTED`;
   - login inexistente → `USER_NOT_FOUND`;
   - HTTP 401 → `BAD_TOKEN`, com mensagem sem o token;
   - `rateLimit.remaining = 0` → `RATE_LIMITED` com `resetAt`.

   Nenhum desses vira exceção genérica. Testes na Task 6.

---

## File Structure

```
package.json                     nome "devdeck", scripts test/lint/typecheck/card
vitest.config.ts                 ambiente node, alias "@/" → src/
.github/workflows/ci.yml         lint, typecheck e test em push e pull request
src/app/page.tsx                 placeholder mínimo, "devdeck: em construção"
src/lib/types.ts                 GithubSnapshot, ContributionTotals, HistorySnapshot, CardModel, BattleResult e tipos auxiliares (§7.2)
src/lib/rules/version.ts         RULES_VERSION
src/lib/rules/normalize.ts       normLog, normLin
src/lib/rules/metrics.ts         deriveMetrics: snapshot → S, R, C365, PR365, REV365, ISS365, AD365, A90, F, Y
src/lib/rules/codex-catalog.json catálogo de ~80 linguagens
src/lib/rules/codex.ts           repoCountsFor, speciesLevel, buildCodex, topSpecies
src/lib/rules/element.ts         tipos elementais, ciclo de vantagem, typeOf, beats, frases de vantagem
src/lib/rules/stats.ts           computeStats, computeOvr
src/lib/rules/rarity.ts          computeRarity
src/lib/rules/evolution.ts       yearXp, totalXp, stageOf
src/lib/rules/serial.ts          serialOf
src/lib/rules/card.ts            buildCard: snapshot + histórico + now → CardModel
src/lib/rules/narration.ts       modelos de narração por stat e faixa, consolo, espelho
src/lib/rules/battle.ts          battle
src/lib/github/login.ts          normalizeLogin, isValidLogin
src/lib/github/errors.ts         GithubError e códigos
src/lib/github/queries.ts        Q1 (CardVolatile), Q1b (página de repositórios), buildHistoryQuery
src/lib/github/normalize.ts      toSnapshot, toHistory
src/lib/github/client.ts         createGithubClient: fetchSnapshot, fetchHistory, com retry
scripts/card.ts                  CLI pnpm card <login> [--json]
tests/fixtures/github/           respostas fictícias no formato exato da API (exemplo-dev, org, vazio, 3 páginas)
tests/**/*.test.ts               espelham src/lib
```

---

### Task 1: Repositório, scaffold e tipos

**Files:**
- Create: o scaffold do Next.js na raiz, `vitest.config.ts`, `.github/workflows/ci.yml`, `src/lib/types.ts`, `src/lib/rules/version.ts`, `tests/smoke.test.ts`
- Modify: `package.json`, `.gitignore`, `src/app/page.tsx`

**Interfaces:**
- Produces: todos os tipos de §7.2 em `src/lib/types.ts`, com estes complementos que o spec deixa abertos:
  - `type ElementType = 'metal' | 'corporativo' | 'mobile' | 'web' | 'script' | 'dados' | 'lambda' | 'neutro'`
  - `type StatKey = 'poder' | 'constancia' | 'velocidade' | 'sinergia' | 'versatilidade' | 'carisma'`, com `STAT_ORDER: StatKey[]` na ordem de §4.7
  - `type Stage = 'bit' | 'byte' | 'kilobyte' | 'megabyte' | 'gigabyte' | 'terabyte'`
  - `interface CodexEntry { id: number | null; name: string; color: string | null; type: ElementType; level: 1|2|3|4|5|6; repos: number; stars: number; bytes: number; firstSeen: string }`, em que `id: null` marca uma espécie não catalogada
  - `type Badge = { id: string }` (Fase 2, sempre `[]` agora)
  - `BattleResult` ganha `verdict: string`, a frase final, incluindo a do espelho
  - `GithubSnapshot` ganha `contributionYears: number[]`, que vem de `lastYear`, porque a Q2 depende dele
  - `RULES_VERSION` em `version.ts`

- [ ] **Step 1: Criar o repositório e o scaffold**

Run: `git init -b main && pnpm create next-app@latest . --ts --eslint --app --src-dir --import-alias "@/*" --use-pnpm --no-tailwind --turbopack --yes`
Expected: o projeto sobe e as pastas existentes (`docs/`, `specs/`, `mockup/`, `brand/`) ficam intactas. Se o `create-next-app` recusar uma pasta que não está vazia, gere em uma pasta temporária e mova os arquivos para a raiz.

- [ ] **Step 2: Ajustar o projeto**

- `package.json`: `"name": "devdeck"` e os scripts `"test": "vitest run"`, `"typecheck": "tsc --noEmit"`, `"card": "tsx scripts/card.ts"`.
- Instalar as dev deps `vitest`, `tsx` e `@types/node`.
- `tsconfig`: `"strict": true` e `"resolveJsonModule": true`.
- `.gitignore`: acrescentar `.taste-skill/`, `.env*` e `tests/recordings/`.
- `src/app/page.tsx`: devolve só `devdeck: em construção`.

- [ ] **Step 3: Escrever o teste de fumaça**

```ts
// tests/smoke.test.ts
import { RULES_VERSION } from '@/lib/rules/version';
test('rules version', () => { expect(RULES_VERSION).toBe('rules@2026.1'); });
```

- [ ] **Step 4: Escrever `src/lib/types.ts` e `version.ts`, e rodar o teste**

Run: `pnpm test && pnpm typecheck && pnpm lint`
Expected: 1 teste passa, e o typecheck e o lint passam sem erros.

- [ ] **Step 5: Adicionar o CI**

`.github/workflows/ci.yml`: `pnpm/action-setup`, Node 24, `pnpm install --frozen-lockfile`, depois `pnpm lint`, `pnpm typecheck` e `pnpm test`, em `push` e `pull_request`.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: scaffold devdeck com Next.js, Vitest e tipos do spec"
```

---

### Task 2: Normalização e métricas

**Files:**
- Create: `src/lib/rules/normalize.ts`, `src/lib/rules/metrics.ts`
- Test: `tests/rules/normalize.test.ts`, `tests/rules/metrics.test.ts`

**Interfaces:**
- Consumes: `GithubSnapshot` (Task 1)
- Produces:
  - `normLog(x: number, ref: number): number` e `normLin(x: number, ref: number): number`, ambos limitados a 0..99, com `Math.round`.
  - `interface Metrics { S: number; R: number; C365: number; PR365: number; REV365: number; ISS365: number; AD365: number; A90: number; F: number; Y: number }`
  - `deriveMetrics(s: GithubSnapshot, now: Date): Metrics`

- [ ] **Step 1: Escrever os testes que falham**

```ts
expect(normLog(120, 10000)).toBe(52); expect(normLog(0, 10000)).toBe(0); expect(normLog(1e9, 10000)).toBe(99);
expect(normLin(140, 250)).toBe(55); expect(normLin(500, 250)).toBe(99);
// metrics, com now = 2026-12-05T12:00:00Z
// calendário: 140 dias com contagem > 0 em 2025-12-06..2026-12-05; 180 contribuições somadas em 2026-09-07..2026-12-05
expect(m.AD365).toBe(140); expect(m.A90).toBe(180);
// dias 2025-12-05 (fora) e 2026-12-06 (futuro) com contagem 50 não mudam AD365 nem A90
// S soma as estrelas de todos os repos, arquivados incluídos; R = repoTotalCount
// Y: conta criada em 2016-12-06 → 9; em 2016-12-05 → 10
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `pnpm vitest run tests/rules/normalize.test.ts tests/rules/metrics.test.ts`
Expected: FAIL, os módulos não existem.

- [ ] **Step 3: Implementar**

Datas do calendário são `YYYY-MM-DD`. Compare strings de data UTC: `today = now.toISOString().slice(0, 10)` e os limites `today - 364` e `today - 89` dias. C365, PR365, REV365 e ISS365 vêm de `s.lastYear`, e F de `s.followers`.

- [ ] **Step 4: Rodar e ver passar**

Run: `pnpm vitest run tests/rules`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/rules tests/rules && git commit -m "feat(rules): normalização e métricas de entrada"
```

---

### Task 3: Codex e tipo elemental

**Files:**
- Create: `src/lib/rules/codex-catalog.json`, `src/lib/rules/codex.ts`, `src/lib/rules/element.ts`
- Test: `tests/rules/codex.test.ts`, `tests/rules/element.test.ts`

**Interfaces:**
- Consumes: `GithubSnapshot['repos']`, `CodexEntry`, `ElementType` (Task 1)
- Produces:
  - `repoCountsFor(repo, language: string): boolean`
  - `speciesLevel(n: number): 1|2|3|4|5|6`
  - `buildCodex(repos): CodexEntry[]`, ordenado por nível desc, depois bytes desc, depois nome
  - `topSpecies(codex, n = 3): CodexEntry[]`
  - `typeOf(codex): ElementType`
  - `beats(a: ElementType, b: ElementType): boolean`
  - `ADVANTAGE_LINE: Record<Exclude<ElementType,'neutro'>, string>`, uma frase por tipo, por exemplo `metal: 'performance atropela burocracia'`. Reaproveite as de `mockup/app.js` (`FLAVOR`).
- Catálogo: `Array<{ id: number; linguistName: string; type: ElementType; year: number; color: string }>`.
  - Tem 80 entradas, com `id` de 1 a 80 em ordem de `year`. O #001 é Assembly.
  - A cor é a do GitHub Linguist.
  - As linguagens da tabela de §4.3 têm exatamente o tipo da tabela. As demais são `neutro`.

- [ ] **Step 1: Escrever os testes que falham**

```ts
// CA-4.2
expect([1,2,3,4,8,16,32,100].map(speciesLevel)).toEqual([1,2,2,3,4,5,6,6]);
// CA-4.1: conta pela primária, ou por >= 20% dos bytes; 19,9% não conta
// repo sem linguagem: { primaryLanguage: null, languages: [] } não conta para nada e não lança
// desempate: Go e Shell com nível 3, Go com mais bytes → topSpecies()[0].name === 'Go'
// não catalogada: 'Hack' → id null, conta em codex.length
// catálogo: 80 entradas, ids 1..80, years em ordem crescente, todas as linguagens de §4.3 com o tipo certo
expect(typeOf([])).toBe('neutro');
// ciclo: metal vence corporativo, lambda vence metal, nenhum tipo vence a si mesmo, neutro nunca vence nem perde
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `pnpm vitest run tests/rules/codex.test.ts tests/rules/element.test.ts`
Expected: FAIL

- [ ] **Step 3: Implementar**

- `bytes` de uma espécie: a soma dos bytes dessa linguagem em todos os repositórios do snapshot.
- `stars`: a soma das estrelas dos repositórios que contam para a espécie.
- `firstSeen`: o `createdAt` mais antigo entre os repositórios que contam.
- `typeOf`: pega o tipo do catálogo da primeira espécie de `buildCodex`. Uma espécie não catalogada resulta em `neutro`.

- [ ] **Step 4: Rodar e ver passar**

Run: `pnpm vitest run tests/rules`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/rules tests/rules && git commit -m "feat(rules): codex de linguagens e tipo elemental"
```

---

### Task 4: Stats, OVR, raridade, evolução, série e o card

**Files:**
- Create: `src/lib/rules/stats.ts`, `rarity.ts`, `evolution.ts`, `serial.ts`, `card.ts`
- Test: `tests/rules/stats.test.ts`, `rarity.test.ts`, `evolution.test.ts`, `card.test.ts`, `tests/fixtures/snapshots/exemplo-dev.ts`

**Interfaces:**
- Consumes: `Metrics`, `deriveMetrics` (Task 2), `buildCodex`, `typeOf` (Task 3)
- Produces:
  - `computeStats(m: Metrics, L: number): CardModel['stats']`
  - `computeOvr(stats): number`
  - `computeRarity(S: number, A90: number): CardModel['rarity']`
  - `yearXp(t: ContributionTotals): number`
  - `totalXp(history: HistorySnapshot | null, currentYear: ContributionTotals, Y: number): number`
  - `stageOf(xp: number): { stage: Stage; nextStageXp: number | null }`
  - `serialOf(githubId: number): string`
  - `buildCard(s: GithubSnapshot, h: HistorySnapshot | null, now: Date): CardModel`
- Fixture `exemploDevSnapshot`: um `GithubSnapshot` com S=120, AD365=140, A90=180 (portanto rara), C365=620, PR365=45, REV365=30, ISS365=12, F=85, 6 espécies e `contributionYears` [2024, 2025, 2026].

- [ ] **Step 1: Escrever os testes que falham**

```ts
// §4.2, exemplo trabalhado
expect(card.stats).toEqual({ poder: 52, constancia: 55, velocidade: 84, sinergia: 70, versatilidade: 50, carisma: 48 });
expect(card.ovr).toBe(61);
// §4.4, tabela de exemplos (S, A90 → tier)
[[5,30,'comum'],[120,180,'rara'],[1000,30,'rara'],[3000,100,'lendaria'],[10000,0,'rara']]
// o score não é arredondado: computeRarity(120,180).score ≈ 68,0 (toBeCloseTo, 1 casa)
// travas: S=999 com score >= 85 nunca dá lendária; S=50000 com A90=0 dá rara
// evolução: 8000 commits → yearXp 5000; (500, 50, 30, 10, 3) → 890; soma 4000 + Y=5 → 4500
expect(stageOf(2499).stage).toBe('byte'); expect(stageOf(2500).stage).toBe('kilobyte');
expect(stageOf(80000)).toEqual({ stage: 'terabyte', nextStageXp: null });
expect(stageOf(9200)).toEqual({ stage: 'kilobyte', nextStageXp: 10000 });
// série: '#' + 4 hex maiúsculos, estável para o mesmo githubId, independente do login
expect(serialOf(1)).toMatch(/^#[0-9A-F]{4}$/);
// card: rulesVersion; mudar o login com o mesmo githubId mantém a série; buildCard é determinístico (dois toEqual)
// perfil vazio (sem repos, totais zero, calendário zerado) → flags.emptyProfile true, stats todos 0, estágio bit, tipo neutro
// partialData do snapshot passa para flags.partialData; stale é false; badges é []
// raw traz as 10 métricas e L
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `pnpm vitest run tests/rules`
Expected: FAIL nos módulos novos

- [ ] **Step 3: Implementar**

- `serialOf`: FNV-1a 32 bits sobre `String(githubId)`; usar os 16 bits baixos.
- `totalXp`:
  - soma `yearXp` de cada ano de `history.years`, exceto o ano corrente;
  - soma `yearXp(currentYear)`;
  - soma `100 × Y`.
- O limite de 10 requisições simultâneas por instância entra com o servidor, na Fase 1.
- `buildCard`:
  - `codex = topSpecies(buildCodex(repos), 3)`;
  - `L = buildCodex(...).length`;
  - `emptyProfile = repos.length === 0 && C365+PR365+REV365+ISS365 === 0 && AD365 === 0`.

- [ ] **Step 4: Rodar e ver passar**

Run: `pnpm vitest run tests/rules`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/rules tests && git commit -m "feat(rules): stats, OVR, raridade, evolução e CardModel"
```

---

### Task 5: Batalha e narração

**Files:**
- Create: `src/lib/rules/narration.ts`, `src/lib/rules/battle.ts`
- Test: `tests/rules/battle.test.ts`

**Interfaces:**
- Consumes: `CardModel` (Task 4), `beats` e `ADVANTAGE_LINE` (Task 3), `STAT_ORDER` (Task 1)
- Produces:
  - `battle(a: CardModel, b: CardModel): BattleResult`
  - `NARRATION: Record<StatKey, Record<'apertada'|'clara'|'massacre', [string, string, string]>>`, com marcadores `{vencedor}`, `{perdedor}`, `{a}` e `{b}`
  - `CONSOLATION: string[]`, as frases de consolo do verdict
  - `MIRROR_VERDICT = 'Você enfrentou seu maior rival: você mesmo'`

- [ ] **Step 1: Escrever os testes que falham**

```ts
// rodadas na ordem STAT_ORDER; vantagem ×1,15 só para quem vence o tipo do outro
// |diferença| < 1 → rodada 'empate', ninguém pontua
// desempates: rodadas → soma dos efetivos → evolution.xp → 'empate-tecnico'
// simetria: para pares do deck do mockup, battle(b,a) é o espelho de battle(a,b):
//   winner trocado, score trocado, rounds com a/b trocados e a MESMA narração
// determinismo: duas chamadas iguais dão o mesmo toEqual
// espelho: battle(x, x) → winner 'empate' e verdict === MIRROR_VERDICT
// margem 30 → narração do conjunto 'massacre' daquele stat
// NARRATION tem 6 × 3 × 3 = 54 frases não vazias
// nenhuma frase contém palavras da lista BANIDAS (lixo, inútil, fraco, vergonha, ridículo, perdedor)
// o verdict de uma vitória contém o login do perdedor e uma frase de CONSOLATION
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `pnpm vitest run tests/rules/battle.test.ts`
Expected: FAIL

- [ ] **Step 3: Implementar**

- A variante sai de `fnv1a([a.login, b.login].sort().join('|') + ':' + roundIndex) % 3`. Ordenar os logins mantém a mesma narração nas duas ordens.
- A narração é escrita do ponto de vista de quem venceu a rodada, então não depende de qual lado é `a`.
- As frases são suas, em pt-BR e no tom de §4.7, item 8.

- [ ] **Step 4: Rodar e ver passar**

Run: `pnpm vitest run tests/rules`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/rules tests/rules && git commit -m "feat(rules): batalha determinística e narração"
```

---

### Task 6: Cliente do GitHub, normalizador e testes de contrato

**Files:**
- Create: `src/lib/github/login.ts`, `errors.ts`, `queries.ts`, `normalize.ts`, `client.ts`
- Create: `tests/fixtures/github/exemplo-dev.q1.json`, `exemplo-dev.q2.json`, `org.q1.json`, `not-found.q1.json`, `empty.q1.json`, `many-repos.page1.json`, `page2.json`, `page3.json`
- Test: `tests/github/login.test.ts`, `normalize.test.ts`, `client.test.ts`

**Interfaces:**
- Consumes: `GithubSnapshot`, `HistorySnapshot` (Task 1); a fixture de snapshot de `exemplo-dev` (Task 4) como resultado esperado
- Produces:
  - `normalizeLogin(raw: string): string`, que faz trim, tira o `@` e põe em minúsculas
  - `isValidLogin(login: string): boolean`
  - `class GithubError extends Error { code: 'INVALID_LOGIN'|'USER_NOT_FOUND'|'ORG_NOT_SUPPORTED'|'BAD_TOKEN'|'RATE_LIMITED'|'UPSTREAM'; resetAt?: string }`
  - `Q1_CARD_VOLATILE`, `Q1B_REPOS_PAGE` e `buildHistoryQuery(years: number[]): string`; esta última lança erro se algum ano não for inteiro
  - `toSnapshot(q1: unknown, extraRepoPages: unknown[], now: Date): GithubSnapshot`
  - `toHistory(q2: unknown, now: Date): HistorySnapshot`
  - `createGithubClient(opts: { token: string; fetch?: typeof fetch; sleep?: (ms: number) => Promise<void> }): { fetchSnapshot(login: string, now: Date): Promise<GithubSnapshot>; fetchHistory(login: string, contributionYears: number[], now: Date): Promise<HistorySnapshot> }`

- [ ] **Step 1: Escrever as fixtures**

- Cada fixture é a resposta GraphQL completa, `{ "data": { ... } }`, no formato exato das consultas de §6.5, com nomes e números fictícios.
- `exemplo-dev.q1.json` produz, via `toSnapshot`, o mesmo snapshot da fixture da Task 4.
- `many-repos.page1.json` tem `hasNextPage: true` e `totalCount: 340`. A `page3.json` ainda tem `hasNextPage: true`.

- [ ] **Step 2: Escrever os testes que falham**

```ts
expect(normalizeLogin('  @Exemplo-Dev ')).toBe('exemplo-dev');
['exemplo--dev','-x','x-','a'.repeat(40),'ex mplo','exemplo_dev'].forEach(l => expect(isValidLogin(l)).toBe(false));
// contrato: buildCard(toSnapshot(fixture q1), toHistory(fixture q2), now).ovr === 61
// o snapshot não tem chaves email, location, company nem bio, em nenhum nível
// org.q1 → GithubError ORG_NOT_SUPPORTED; not-found.q1 (owner null) → USER_NOT_FOUND
// empty.q1 → snapshot válido, repos [], partialData false
// paginação: page1..page3 → 300 repos e partialData true; fetch chamado exatamente 3 vezes
// login inválido → INVALID_LOGIN e fetch nunca é chamado
// HTTP 401 → BAD_TOKEN, e a mensagem não contém o token passado ('ghp_teste123')
// HTTP 502 duas vezes e depois 200 → sucesso com 3 chamadas; 502 três vezes → UPSTREAM; sleep recebe Retry-After quando presente
// rateLimit.remaining 0 com resetAt → RATE_LIMITED com resetAt
expect(() => buildHistoryQuery([2019.5])).toThrow();
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `pnpm vitest run tests/github`
Expected: FAIL

- [ ] **Step 4: Implementar**

- Use `fetch` direto em `https://api.github.com/graphql`, para que o teste injete um `fetch` falso.
- Monte as variáveis:
  - `from = now − 365 dias`;
  - `to = now`;
  - `yearFrom = 1º de janeiro do ano de now, UTC`.
- A Q2 tem um alias `y{ano}` por ano passado de `contributionYears`, com `from` e `to` cobrindo o ano UTC inteiro.

- [ ] **Step 5: Rodar e ver passar**

Run: `pnpm test`
Expected: PASS em tudo

- [ ] **Step 6: Commit**

```bash
git add src/lib/github tests && git commit -m "feat(github): cliente GraphQL Q1/Q2, normalizador e testes de contrato"
```

---

### Task 7: CLI `pnpm card <login>`

**Files:**
- Create: `scripts/card.ts`, `src/lib/format-card.ts`
- Test: `tests/format-card.test.ts`

**Interfaces:**
- Consumes: `createGithubClient`, `normalizeLogin` (Task 6), `buildCard` (Task 4)
- Produces: `formatCard(card: CardModel): string`, um texto puro para o terminal

- [ ] **Step 1: Escrever o teste que falha**

```ts
// formatCard do card de exemplo-dev contém '@exemplo-dev', 'OVR 61', 'rara' e as 6 linhas de stat com valor,
// por exemplo 'poder', '52', o estágio com xp e próximo limiar, as espécies e 'rules@2026.1'
```

- [ ] **Step 2: Rodar e ver falhar, implementar `formatCard`, rodar e ver passar**

Run: `pnpm vitest run tests/format-card.test.ts`
Expected: FAIL, depois PASS

- [ ] **Step 3: Escrever `scripts/card.ts`**

- Lê o login de `argv[2]` e a flag `--json`.
- Sem `GITHUB_TOKEN`, sai com código 1 e esta mensagem:

  `Defina GITHUB_TOKEN. Para testar localmente: GITHUB_TOKEN=$(gh auth token) pnpm card <login>`

- Um `GithubError` imprime uma linha em pt-BR por código, sem pilha e sem token, e sai com código 1.
- `--json` imprime `JSON.stringify(card, null, 2)`.

- [ ] **Step 4: Verificar com um perfil real**

Run: `GITHUB_TOKEN=$(gh auth token) pnpm card octocat`
Expected:
- imprime o card do octocat, com OVR, raridade, estágio e espécies;
- `pnpm card github` imprime a mensagem de organização;
- `pnpm card exemplo--dev` imprime a mensagem de login inválido.

Anote no PR o `rateLimit.cost` visto nas consultas, que é uma medição pedida pela Fase 0.

- [ ] **Step 5: Commit**

```bash
git add scripts src/lib/format-card.ts tests package.json && git commit -m "feat(cli): pnpm card <login> imprime o CardModel"
```

---

## Fora deste plano (próximos planos da Fase 0 e da Fase 1)

- **Calibração com cerca de 1.000 perfis:** usa o orçamento do token e depende de uma amostra definida com você. Fica para um plano próprio.
- **Validação do `sort:` na Q3:** só faz sentido junto com as conquistas.
- **Deploy de preview na Vercel e Upstash:** dependem das suas contas.

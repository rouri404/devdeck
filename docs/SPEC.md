# DevDeck — Especificação Técnica

> Cards colecionáveis gerados a partir de perfis públicos do GitHub.

| Campo | Valor |
|---|---|
| Status | Rascunho para revisão |
| Data | 2026-12-05 |
| Versão da spec | 1.0 |
| Codinome do repositório | `pokedev` |
| Versão das regras de jogo | `rules@2026.1` |

---

## 0. Premissas

Nenhuma pergunta foi feita antes desta spec. Os pontos abaixo foram assumidos e devem ser confirmados ou corrigidos. As premissas marcadas com ⚠️ são as que mais mudam a arquitetura se estiverem erradas.

| ID | Premissa | Impacto se estiver errada |
|---|---|---|
| P-01 ⚠️ | **Sem contas de usuário na v1.** Qualquer pessoa gera o card de qualquer username público. Login com GitHub existe só para opt-out. | Se a coleção/álbum precisar ser persistida já na v1, entra um banco relacional (ver Fase 3). |
| P-02 ⚠️ | **Projeto pessoal, sem monetização no início.** | Hospedagem no plano gratuito da Vercel (Hobby) não permite uso comercial. Se houver monetização, o custo passa a ser o do plano Pro. |
| P-03 ⚠️ | **Escala inicial modesta:** até ~5 mil cards únicos por dia, com picos de lançamento tratados por degradação controlada. | Escala maior exige distribuir chamadas à API com tokens OAuth dos próprios usuários (Fase 3). |
| P-04 | Apenas **contas de usuário**. Organizações ficam para depois. | — |
| P-05 | Só usamos o que o GitHub expõe publicamente. Contagens privadas anonimizadas entram apenas quando o próprio usuário as tornou visíveis no perfil. | — |
| P-06 | Interface do site em pt-BR. A imagem do card pode ser exportada em `pt` ou `en`, porque muitos READMEs são em inglês. | — |
| P-07 | "Atividade recente" significa os **últimos 90 dias** (para raridade) e os **últimos 365 dias** (para os stats). | — |
| P-08 | Semanas e dias são calculados em **UTC**. | — |
| P-09 | Todas as fórmulas são valores iniciais, a calibrar na Fase 0 com uma amostra de perfis. Elas ficam versionadas em `RULES_VERSION`. | — |
| P-10 | O nome do produto é provisório: **DevDeck**. A funcionalidade pedida como "Pokédex de linguagens" se chama **Codex de Linguagens** (ver risco R-08). | — |

---

## 1. Visão geral e objetivos

### 1.1 O que é

O DevDeck transforma um perfil público do GitHub em uma **carta colecionável**: avatar, tipo elemental derivado da linguagem principal, seis atributos numéricos, raridade, estágio de evolução e conquistas. As cartas podem **batalhar** entre si, viram **imagem para o README** e revelam um **Codex** com as linguagens que a pessoa já "capturou".

### 1.2 Objetivos

| # | Objetivo | Métrica de sucesso (90 dias após o lançamento) |
|---|---|---|
| O1 | Ser divertido e compartilhável | ≥ 20% dos cards gerados resultam em compartilhamento (README, batalha ou download) |
| O2 | Virar presença fixa em READMEs de perfil | ≥ 500 logins distintos servidos pelo endpoint de imagem por semana |
| O3 | Funcionar bem sob carga sem estourar o rate limit do GitHub | < 0,1% de respostas com erro de upstream; taxa de acerto de cache nas imagens ≥ 90% |
| O4 | Ser rápido | p95 < 100 ms com acerto de CDN; p95 < 4 s com cache frio |
| O5 | Custar quase nada | ≤ US$ 20/mês até 5 mil cards únicos por dia |
| O6 | Ser justo e transparente | 100% das fórmulas documentadas na página "Como calculamos" |

### 1.3 Não objetivos

- **Não** é uma ferramenta de avaliação profissional. O card mede atividade pública no GitHub, não a competência de alguém. Isso aparece explicitamente no site.
- **Não** acessa repositórios privados.
- **Não** cria ranking público de pessoas que não pediram para participar.

---

## 2. Público e personas

| Persona | Quem é | O que quer | O que precisa da gente |
|---|---|---|---|
| **Ana, dev júnior** | 1 ano de GitHub, muitos projetos de estudo | Um card bonito no README e motivação para codar | Card que não a humilhe com números baixos (escala logarítmica, estágios divertidos), dicas de "como evoluir" |
| **Bruno, mantenedor open source** | 10+ anos de GitHub, repositórios populares | Card fiel ao que ele construiu, atualizado sozinho | Dados corretos, README que se atualiza via Action, opção de opt-out |
| **Carla, organizadora de comunidade** | Tech lead, organiza meetups e hackathons | Brincadeira coletiva: batalhas entre participantes | Links de batalha compartilháveis e com preview, resultado determinístico e explicável |
| **Anti-persona: recrutador(a)** | Busca métricas para filtrar candidatos | Ranquear pessoas | Aviso explícito de que o card não serve para isso; nenhum filtro ou ranking de busca de pessoas |

---

## 3. Escopo da v1 e o que fica para depois

### 3.1 Priorização das funcionalidades

Critérios: valor para o usuário, potencial de viralização e custo (de desenvolvimento e de chamadas à API).

| # | Funcionalidade | Valor | Viralização | Custo | Fase |
|---|---|---|---|---|---|
| 1 | Card do dev | Alto, é o núcleo | Médio | Médio | **v1** |
| 3 | Raridade | Alto | Alto | Baixo (usa dados do card) | **v1** |
| 5 | Card para README (PNG/SVG + Action) | Alto | **Muito alto**: cada README vira vitrine | Médio | **v1** |
| 2 | Batalha entre devs | Alto | **Muito alto**: link compartilhável | Baixo (usa stats prontos) | **v1** |
| 7 | Evolução no tempo | Médio | Médio | Médio (histórico por ano) | **v1 parcial**: estágio e moldura no card. **Fase 2**: linha do tempo |
| 4 | Codex de Linguagens | Médio | Médio | Baixo (dados já buscados) | **v1 parcial**: top 3 linguagens no card. **Fase 2**: tela do Codex |
| 6 | Conquistas | Médio | Médio | Alto (consultas extras) | **Fase 2** |

### 3.2 Dentro da v1

- Geração do card a partir de um username (página web e JSON).
- Seis stats, OVR, tipo elemental, raridade, estágio de evolução e top 3 linguagens no card.
- Batalha 1×1 com URL compartilhável e imagem de preview (OG).
- Endpoints de imagem `.svg` e `.png` para README, com temas e idioma.
- Modelo de GitHub Action para atualização automática (YAML copiável).
- Cache em camadas e tratamento de rate limit com degradação controlada.
- Página "Como calculamos" e página de privacidade com opt-out via login GitHub.

### 3.3 Fora da v1

| Item | Fase |
|---|---|
| Tela do Codex de Linguagens (coleção e silhuetas) | 2 |
| Conquistas (badges) | 2 |
| Linha do tempo de evolução por ano | 2 |
| Layout compacto do card (banner horizontal) | 2 |
| GitHub Action publicada no Marketplace (em vez de YAML copiável) | 2 |
| Contas, álbum para colecionar cards de outros devs | 3 |
| Conquistas permanentes (uma vez obtida, nunca se perde) | 3 |
| Ranking de batalhas (apenas para quem aderir) | 3 |
| Cards de organização ("guildas") | 3 |
| Variantes cosméticas (foil, temas sazonais) | 3 |
| Batalhas de deck 3×3, trocas de cartas | Ideias, sem fase |
| Repositórios privados, monetização, app mobile | Fora do escopo |

---

## 4. Regras de negócio

Todas as regras ficam em **funções puras** (`src/lib/rules/*`), sem I/O, versionadas por `RULES_VERSION`. Para o mesmo snapshot e a mesma versão de regras, o card resultante é sempre idêntico.

### 4.1 Métricas de entrada

Todas vêm de repositórios **próprios e que não são fork**, salvo indicação.

| Símbolo | Métrica | Fonte (GraphQL) |
|---|---|---|
| `S` | Total de estrelas nos repositórios próprios (inclui arquivados) | `repositories.nodes.stargazerCount` |
| `R` | Quantidade de repositórios próprios | `repositories.totalCount` |
| `C365` | Contribuições de commit nos últimos 365 dias | `contributionsCollection.totalCommitContributions` |
| `PR365` | PRs abertos nos últimos 365 dias | `totalPullRequestContributions` |
| `REV365` | Code reviews nos últimos 365 dias | `totalPullRequestReviewContributions` |
| `ISS365` | Issues abertas nos últimos 365 dias | `totalIssueContributions` |
| `AD365` | Dias com ≥ 1 contribuição nos últimos 365 dias | `contributionCalendar` |
| `A90` | Soma das contribuições nos últimos 90 dias | `contributionCalendar` |
| `F` | Seguidores | `followers.totalCount` |
| `L` | Espécies no Codex (ver 4.5) | derivado de `languages` |
| `Y` | Anos completos de conta | `createdAt` |

### 4.2 Stats do card (0 a 99)

Funções de normalização, com arredondamento padrão (`Math.round`):

```
normLog(x, ref) = min(99, round(99 × ln(1 + x) / ln(1 + ref)))
normLin(x, ref) = min(99, round(99 × x / ref))
```

A escala logarítmica impede que outliers esmaguem todo mundo e evita números humilhantes para iniciantes.

| Stat | Ícone | Significado | Fórmula | Referência que vale 99 |
|---|---|---|---|---|
| **PODER** | ⚔️ | Impacto | `normLog(S, 10000)` | 10 mil estrelas |
| **CONSTÂNCIA** | 🛡️ | Regularidade | `normLin(AD365, 250)` | 250 dias ativos no ano |
| **VELOCIDADE** | ⚡ | Volume recente | `normLog(C365, 2000)` | 2 mil commits no ano |
| **SINERGIA** | 🤝 | Colaboração | `normLog(PR365 + REV365 + 0,5 × ISS365, 500)` | 500 interações |
| **VERSATILIDADE** | 🧠 | Amplitude | `normLin(L, 12)` | 12 espécies |
| **CARISMA** | ✨ | Alcance | `normLog(F, 10000)` | 10 mil seguidores |

**OVR (nota geral)**, exibida em destaque:

```
OVR = round(0,25·PODER + 0,20·CONSTÂNCIA + 0,20·VELOCIDADE
          + 0,15·SINERGIA + 0,10·VERSATILIDADE + 0,10·CARISMA)
```

**Exemplo trabalhado** (`@exemplo-dev`, fictício): S=120, AD365=140, C365=620, PR365=45, REV365=30, ISS365=12, L=6, F=85.

| Stat | Cálculo | Valor |
|---|---|---|
| PODER | 99 × ln 121 / ln 10001 | 52 |
| CONSTÂNCIA | 99 × 140 / 250 | 55 |
| VELOCIDADE | 99 × ln 621 / ln 2001 | 84 |
| SINERGIA | 99 × ln 82 / ln 501 (x = 45+30+6) | 70 |
| VERSATILIDADE | 99 × 6 / 12 | 50 |
| CARISMA | 99 × ln 86 / ln 10001 | 48 |
| **OVR** | 13 + 11 + 16,8 + 10,5 + 5 + 4,8 | **61** |

### 4.3 Tipo elemental

O tipo do dev vem da **espécie de maior nível no Codex**. Em caso de empate, vence a que tiver mais bytes. Sem nenhuma linguagem, o tipo é **Neutro**.

| Tipo | Linguagens (nomes do GitHub Linguist) |
|---|---|
| ⚙️ **Metal** | C, C++, Rust, Go, Zig, Assembly |
| 🏢 **Corporativo** | Java, C#, Visual Basic .NET, COBOL, Groovy |
| 📱 **Mobile** | Kotlin, Swift, Dart, Objective-C |
| 🌐 **Web** | JavaScript, TypeScript, HTML, CSS, SCSS, PHP, Vue, Svelte, Astro |
| 🐚 **Script** | Shell, Ruby, Perl, Lua, PowerShell, Nix, HCL, Dockerfile |
| 🧪 **Dados** | Python, R, Julia, Jupyter Notebook, SQL, MATLAB |
| 🧬 **Lambda** | Haskell, Elixir, Erlang, Clojure, Scala, OCaml, F#, Elm |
| ⚪ **Neutro** | Linguagens fora da tabela, ou nenhuma linguagem |

A tabela completa fica em `codex-catalog.json` (ver 4.5).

**Ciclo de vantagem** (cada tipo vence o seguinte, e o último vence o primeiro):

```
Metal → Corporativo → Mobile → Web → Script → Dados → Lambda → Metal
```

Cada vantagem tem uma frase de efeito, por exemplo "Metal vence Corporativo: performance atropela burocracia" e "Lambda vence Metal: abstração dobra o aço". Neutro não tem vantagem nem desvantagem.

### 4.4 Raridade

```
scoreRaridade = 0,6 × normLog(S, 5000) + 0,4 × normLog(A90, 400)
```

| Raridade | Condição inicial | Acabamento visual |
|---|---|---|
| **Comum** ● | score < 60 | Fosco, símbolo ● |
| **Rara** ★ | 60 ≤ score < 85 | Brilho prateado linear, símbolo ★ |
| **Lendária** ★★★ | score ≥ 85 | Holográfico arco-íris, símbolo ★★★ |

**Travas** (aplicadas depois do score, nesta ordem):

1. `S ≥ 1000` garante no mínimo **Rara**, para que um projeto famoso não vire "Comum" por inatividade.
2. **Lendária** exige `S ≥ 1000` **e** `A90 ≥ 30`. Caso contrário, o máximo é Rara.
3. `A90 = 0` limita o resultado a **Rara**.

Exemplos:

| S | A90 | Score | Resultado |
|---|---|---|---|
| 5 | 30 | 35,4 | Comum |
| 120 | 180 | 68,0 | Rara |
| 1000 | 30 | 70,8 | Rara |
| 3000 | 100 | 86,2 | Lendária |
| 10000 | 0 | 59,4 | Rara (trava 1) |

O score não é arredondado; os limiares são comparados com o valor exato.

**Calibração (Fase 0):** coletar uma amostra de cerca de 1.000 perfis ativos e ajustar os limiares para uma distribuição-alvo de aproximadamente **80% Comum, 17% Rara e 3% Lendária**. Se a distribuição se mostrar instável, trocar os limiares fixos por percentis.

### 4.5 Codex de Linguagens: espécies e níveis

**Quando um repositório conta para a linguagem X:** quando X é a linguagem primária do repositório **ou** quando X representa ≥ 20% dos bytes dele. Forks não contam; repositórios arquivados contam.

**Espécie:** cada linguagem com pelo menos 1 repositório que conta. `L` é o número de espécies descobertas.

**Nível** (n = repositórios que contam para a linguagem):

```
nível = min(6, floor(log2(n)) + 1)
```

| Nível | Repositórios | Nome do estágio |
|---|---|---|
| 1 | 1 | Ovo |
| 2 | 2–3 | Filhote |
| 3 | 4–7 | Jovem |
| 4 | 8–15 | Adulto |
| 5 | 16–31 | Ancião |
| 6 | 32+ | Mítico |

**Ficha de cada espécie:** número no catálogo (#001…), nome, cor (Linguist), tipo, nível, repositórios, estrelas somadas nesses repositórios, bytes, "avistada pela primeira vez em" (`createdAt` do repositório mais antigo) e domínio (participação percentual nos bytes do usuário).

**Catálogo:** `codex-catalog.json` é curado, com cerca de 80 linguagens, cada uma com `id`, `linguistName`, `type`, `year` e `color`. A numeração segue o ano de criação da linguagem (#001 Assembly … #080 a mais recente). Linguagens fora do catálogo aparecem como **"Espécie não catalogada (#???)"**: contam para `L`, mas não para o percentual de conclusão.

**Arte:** cada espécie ganha um **emblema geométrico gerado** a partir da cor e do nome (hash → forma e padrão). Não usamos criaturas nem arte de terceiros (ver R-08).

### 4.6 Evolução no tempo

**XP por ano civil `y`:**

```
xp(y) = min(commits_y, 5000) × 1
      + prs_y × 5
      + reviews_y × 3
      + issues_y × 2
      + reposCriados_y × 10
```

```
XP_total = Σ xp(y) + 100 × Y
```

O teto de 5 mil commits por ano limita o ganho de quem gera commits automatizados.

**Estágios** (mudam a **moldura e a composição** do card; a raridade muda apenas o **acabamento**):

| Estágio | XP mínimo | Aparência |
|---|---|---|
| **Bit** | 0 | Moldura lisa cinza, avatar pequeno |
| **Byte** | 500 | Borda na cor da linguagem principal |
| **Kilobyte** | 2.500 | Moldura metálica e ícone do tipo |
| **Megabyte** | 10.000 | Moldura entalhada e padrão de fundo do tipo |
| **Gigabyte** | 30.000 | Moldura dourada e trilhas de circuito (animadas na web, estáticas no PNG) |
| **Terabyte** | 75.000 | *Full art*: o avatar ocupa o card inteiro, com aura |

Os nomes em unidades de dados são propositais: brincam com o universo dev sem sugerir senioridade profissional.

Sanidade dos limiares: 500 commits e 50 PRs por ano durante 5 anos dão cerca de 4.000 XP (Kilobyte). 2.000 commits e 200 PRs por ano durante 10 anos dão cerca de 31.000 XP (Gigabyte).

**Linha do tempo (Fase 2):** para cada ano desde a criação da conta, calcular o XP acumulado até o fim do ano e o estágio correspondente. Os eventos "Evoluiu para Megabyte em 2019" aparecem na tela de evolução.

### 4.7 Batalha

**Determinística e simétrica:** `batalha(a, b)` é o espelho exato de `batalha(b, a)`. Não há aleatoriedade.

1. **Seis rodadas**, uma por stat, sempre na ordem PODER, CONSTÂNCIA, VELOCIDADE, SINERGIA, VERSATILIDADE, CARISMA.
2. **Valor efetivo** = `stat × 1,15` se o tipo do dev tem vantagem sobre o tipo do oponente. Caso contrário, `stat × 1,0`.
3. **Vencedor da rodada:** maior valor efetivo. Se `|diferença| < 1`, a rodada empata e ninguém pontua.
4. **Vencedor da batalha:** quem vencer mais rodadas.
5. **Desempates**, nesta ordem: (a) soma dos valores efetivos; (b) maior `XP_total`; (c) **empate técnico** declarado.
6. **Espelho** (`a == b`): permitido. Resulta em empate com mensagem especial ("Você enfrentou seu maior rival: você mesmo").
7. **Narração:** modelos por stat × faixa de margem (apertada < 5, clara 5–20, massacre > 20), com 3 variantes cada. A variante é escolhida por `hash(a, b, rodada) mod 3`, o que mantém o resultado determinístico.
8. **Tom:** a narração brinca com o resultado, nunca com a pessoa. Não há termos depreciativos, e quem perde sempre recebe uma frase de consolo.

### 4.8 Conquistas (Fase 2)

Calculadas sobre os dados disponíveis. Na Fase 2 são **recalculadas a cada atualização**. Na Fase 3 passam a ser **permanentes** (persistidas no banco). Os cálculos são **conservadores**: dados truncados podem esconder uma conquista, mas nunca gerar um falso positivo.

| ID | Nome | Nível | Critério | Fonte |
|---|---|---|---|---|
| `hello-world` | Hello, World | Bronze | ≥ 1 repositório próprio | Q1 |
| `primeiro-pr` | Primeiro PR Aceito | Bronze | ≥ 1 PR mergeado em repositório de outro dono. Mostra repositório e data | Q3 (`search`) |
| `open-source-raiz` | Open Source de Raiz | Ouro | ≥ 10 PRs mergeados em repositórios de outros donos | Q3 |
| `maratona` | Maratona | Ouro | ≥ 100 commits em qualquer janela de 7 dias corridos nos últimos 12 meses | Q3 (`commitContributionsByRepository`) |
| `ofensiva-30` | Ofensiva 30 | Prata | 30 dias seguidos com contribuição (últimos 12 meses) | calendário |
| `ofensiva-100` | Ofensiva 100 | Ouro | 100 dias seguidos | calendário |
| `estrela-cadente` | Estrela Cadente | Prata | Um repositório com ≥ 100 estrelas | Q1 |
| `constelacao` | Constelação | Ouro | ≥ 1.000 estrelas no total | Q1 |
| `poliglota` | Poliglota | Prata | ≥ 5 espécies com nível ≥ 2 | Codex |
| `colecionismo` | Colecionismo | Prata | ≥ 10 espécies descobertas | Codex |
| `olho-clinico` | Olho Clínico | Prata | ≥ 100 reviews em 12 meses | Q1 |
| `caca-bugs` | Caça-Bugs | Bronze | ≥ 50 issues abertas em 12 meses | Q1 |
| `decada` | Década no GitHub | Ouro | Conta com ≥ 10 anos | Q1 |
| `megabyte` | Upgrade de Memória | Prata | Atingiu o estágio Megabyte | Evolução |

O card mostra até 3 conquistas, ordenadas por nível (Ouro > Prata > Bronze) e depois pela ordem da tabela. A página do dev mostra todas, inclusive as bloqueadas em silhueta, com dica de como obtê-las.

---

## 5. Requisitos

### 5.1 Requisitos funcionais

| ID | Requisito | Fase |
|---|---|---|
| RF-01 | Aceitar um username, validá-lo com `^[a-zA-Z0-9](?:[a-zA-Z0-9]\|-(?=[a-zA-Z0-9])){0,38}$` e normalizá-lo para minúsculas na chave de cache | v1 |
| RF-02 | Gerar o card com avatar, nome, login, tipo, 6 stats, OVR, raridade, estágio, top 3 linguagens e número de série | v1 |
| RF-03 | Exibir explicação de cada stat (tooltip com fórmula e valor bruto) | v1 |
| RF-04 | Tratar perfil inexistente, organização, perfil vazio e perfil com opt-out com estados próprios | v1 |
| RF-05 | Batalha entre dois usernames, com rodadas, narração, vencedor e URL compartilhável | v1 |
| RF-06 | Imagem OG da batalha e do card para preview de links | v1 |
| RF-07 | Endpoints `/card/{login}.svg` e `/card/{login}.png` com parâmetros `theme`, `lang` e `size` | v1 |
| RF-08 | Gerador de snippet Markdown/HTML para README, com texto alternativo preenchido | v1 |
| RF-09 | Modelo de GitHub Action (YAML) para atualização automática | v1 |
| RF-10 | Botão "Atualizar agora" (força a atualização, com cooldown) | v1 |
| RF-11 | Opt-out: a pessoa faz login com GitHub e remove o próprio card; também é possível desfazer | v1 |
| RF-12 | Página "Como calculamos" com todas as fórmulas e a versão das regras | v1 |
| RF-13 | Tela do Codex com espécies descobertas, silhuetas das não descobertas, filtro por tipo e progresso | 2 |
| RF-14 | Conquistas na página e no card | 2 |
| RF-15 | Linha do tempo de evolução por ano | 2 |
| RF-16 | Layout compacto do card (banner horizontal) | 2 |

### 5.2 Requisitos não funcionais

| ID | Requisito | Meta |
|---|---|---|
| RNF-01 | Latência com acerto de CDN | p95 < 100 ms |
| RNF-02 | Latência com acerto no Redis (com renderização) | p95 < 800 ms |
| RNF-03 | Latência com cache frio (chamadas ao GitHub) | p95 < 4 s |
| RNF-04 | Determinismo: mesmo snapshot + `RULES_VERSION` + parâmetros → mesmos bytes de imagem | 100% (verificado por teste) |
| RNF-05 | Nenhum timestamp na imagem do README, para que a Action só faça commit quando algo mudar | — |
| RNF-06 | Disponibilidade | 99% (melhor esforço, plano gratuito) |
| RNF-07 | Custo | ≤ US$ 20/mês até a escala de P-03 |
| RNF-08 | Segurança: token do GitHub somente no servidor; validação estrita de entrada; busca de avatar apenas em `avatars.githubusercontent.com` (sem SSRF) | — |
| RNF-09 | SVG servido com `Content-Security-Policy: default-src 'none'; img-src data:; style-src 'unsafe-inline'` e todo texto escapado | — |
| RNF-10 | Acessibilidade: páginas WCAG 2.1 AA; todo dado do card também em texto HTML; animações respeitam `prefers-reduced-motion` | — |
| RNF-11 | Privacidade: nenhum registro de quem consultou quem; logs com IP retidos por no máximo 7 dias | — |
| RNF-12 | Observabilidade: logs estruturados com taxa de acerto de cache, orçamento restante do GitHub, tempo de renderização e erros de upstream | — |
| RNF-13 | Testes: regras com 100% de cobertura de ramos; *golden images* para o renderizador; contrato do normalizador com respostas gravadas | — |
| RNF-14 | Internacionalização: textos do card em `pt` e `en` desde a v1 | — |

---

## 6. Arquitetura e fluxo de dados

### 6.1 Stack proposta

| Camada | Escolha | Por quê |
|---|---|---|
| Linguagem | **TypeScript** de ponta a ponta | Um único idioma no front, no back e nas regras; tipos compartilhados entre o JSON da API e os componentes |
| Framework | **Next.js (App Router)** | Páginas com SSR (bom para preview de links), *route handlers* como API, `next/og` para imagens. Um único deploy cobre front e back |
| Estilo | **Tailwind CSS** nas páginas; *inline styles* no componente do card | O card precisa seguir o subconjunto de CSS que o Satori suporta |
| Renderização de imagem | **Satori** (JSX → SVG) e **resvg** (SVG → PNG), via `next/og` ou diretamente | A mesma fonte de verdade (componente JSX) gera SVG e PNG, sem navegador headless, que seria pesado e caro |
| Cliente GitHub | **`@octokit/graphql`** | A API GraphQL traz perfil, repositórios, linguagens e contribuições em 1 ou 2 chamadas. Na REST seriam dezenas |
| Cache e rate limit próprio | **Upstash Redis** (serverless, cobrança por uso) e `@upstash/ratelimit` | Funciona sem conexão persistente; tem plano gratuito |
| Banco relacional | **Neon Postgres** pelo marketplace da Vercel, driver `pg` com `attachDatabasePool` | Duelos e usuários precisam de uma fonte de verdade, e a última carta de cada dev fica como reserva quando o Redis perde a chave ou o GitHub limita. Detalhes em [ARCHITECTURE.md](ARCHITECTURE.md) |
| Autenticação | **Auth.js** com provedor GitHub, sem escopos extras | Usada apenas para provar a posse da conta no opt-out (v1) e para contas na Fase 3 |
| Hospedagem | **Vercel** (CDN, Fluid compute em `gru1` e Runtime Cache) | Deploy com `git push`, CDN com tags para purgar, plano gratuito para projeto pessoal (P-02) |
| Testes | **Vitest**, **Playwright** (E2E) e `pixelmatch` (imagens) | — |

**Alternativas consideradas:**

- **Cloudflare Workers + KV:** mais barato em escala. Porém o KV tem consistência eventual e limite de escrita no plano gratuito, e o pacote WASM do resvg com fontes fica perto do limite de tamanho do Worker. É o plano B se o custo da Vercel crescer.
- **Servidor Node (Fastify) + SQLite em VPS ou Fly.io:** simples de raciocinar, mas exige operar servidor e CDN à parte.
- **Navegador headless (Puppeteer) para gerar o PNG:** cerca de 10× mais lento e pesado que o Satori; descartado.

### 6.2 Componentes

```
src/
  app/
    page.tsx                         # Home
    u/[login]/page.tsx               # Página do card
    u/[login]/codex/page.tsx         # (Fase 2)
    u/[login]/evolution/page.tsx     # (Fase 2)
    battle/page.tsx                  # Formulário de batalha
    battle/[a]/[b]/page.tsx          # Resultado da batalha
    readme/page.tsx                  # Gerador de embed + Action
    privacy/page.tsx, about/page.tsx
    card/[file]/route.ts             # /card/{login}.svg | .png
    battle-img/[a]/[b]/route.ts      # PNG OG da batalha
    api/v1/...                       # JSON (ver seção 8)
  lib/
    github/   client.ts, queries/*.graphql, normalize.ts, budget.ts
    cache/    redis.ts, singleflight.ts, keys.ts
    rules/    stats.ts, rarity.ts, types.ts, codex.ts, evolution.ts,
              battle.ts, achievements.ts, version.ts   # funções puras
    render/   CardImage.tsx, BattleImage.tsx, fonts/, render.ts
    service/  card-service.ts, battle-service.ts        # orquestração
  data/       codex-catalog.json, narration.pt.json, narration.en.json
```

### 6.3 Visão geral

```mermaid
flowchart LR
  U[Navegador] --> CDN[CDN da Vercel]
  GHR[README no GitHub<br/>via proxy camo] --> CDN
  ACT[GitHub Action<br/>agendada] --> CDN
  CDN -->|miss| RH[Route handlers<br/>Next.js]
  RH --> SVC[CardService]
  SVC <--> NC[Cache do Next<br/>use cache: remote]
  SVC <--> R[(Upstash Redis)]
  SVC <--> PG[(Neon Postgres)]
  SVC -->|miss ou stale| GH[GitHub GraphQL API]
  SVC --> RULES[Motor de regras<br/>funções puras]
  RULES --> REN[Renderer<br/>Satori → resvg]
  REN --> RH
```

### 6.4 Fluxo de uma requisição de card

```mermaid
sequenceDiagram
  participant C as Cliente
  participant CDN
  participant API as Route handler
  participant R as Redis
  participant GH as GitHub GraphQL
  C->>CDN: GET /card/octocat.png
  alt acerto de CDN
    CDN-->>C: PNG (cache)
  else miss
    CDN->>API: repassa
    API->>R: GET optout / neg / snap:octocat
    alt snapshot fresco (< 6 h)
      R-->>API: snapshot
    else snapshot velho (6 h a 7 d)
      R-->>API: snapshot velho
      API-->>API: agenda atualização em segundo plano (after())
    else sem snapshot
      API->>R: SET lock:octocat NX EX 30
      API->>GH: Q1 (perfil + último ano)
      API->>GH: Q2 (histórico por ano, se não houver em cache)
      API->>R: SET snap / hist
    end
    API->>API: regras(snapshot) → CardModel
    API->>API: render(CardModel, params) → PNG
    API-->>CDN: 200 + Cache-Control
    CDN-->>C: PNG
  end
```

### 6.5 Consultas ao GitHub

O GraphQL **exige** token. Usamos um **fine-grained PAT** de uma conta-robô dedicada, com acesso somente leitura a dados públicos, guardado em variável de ambiente e com rotação anual.

**Q1, dados voláteis (v1, toda atualização):**

```graphql
query CardVolatile($login: String!, $from: DateTime!, $to: DateTime!, $yearFrom: DateTime!) {
  owner: repositoryOwner(login: $login) { __typename }
  user(login: $login) {
    databaseId login name avatarUrl(size: 256) createdAt
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false,
                 orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        name stargazerCount isArchived createdAt pushedAt
        primaryLanguage { name color }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          totalSize
          edges { size node { name color } }
        }
      }
    }
    lastYear: contributionsCollection(from: $from, to: $to) {
      totalCommitContributions totalPullRequestContributions
      totalPullRequestReviewContributions totalIssueContributions
      totalRepositoryContributions contributionYears
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
    currentYear: contributionsCollection(from: $yearFrom, to: $to) { ...Totals }
  }
  rateLimit { cost remaining resetAt }
}
```

- Paginação de repositórios: até **3 páginas (300 repositórios)**, ordenadas por estrelas. Acima disso, o card recebe `partialData = true` e um aviso discreto.
- `owner.__typename == "Organization"` → erro `ORG_NOT_SUPPORTED`. `owner == null` → `USER_NOT_FOUND`.

**Q2, histórico (v1, cacheado por 30 dias):** montada dinamicamente com um *alias* por ano passado de `contributionYears`, por exemplo `y2019: contributionsCollection(from: "2019-01-01T00:00:00Z", to: "2019-12-31T23:59:59Z") { ...Totals }`. Os anos são inteiros vindos da própria API, nunca da entrada do usuário. Cada coleção cobre no máximo 1 ano, daí os aliases.

**Q3, conquistas (Fase 2, cacheado por 24 h):**

```graphql
query Achievements($login: String!, $prQuery: String!, $from: DateTime!, $to: DateTime!) {
  externalPRs: search(query: $prQuery, type: ISSUE, first: 1) {
    issueCount
    nodes { ... on PullRequest { url mergedAt repository { nameWithOwner } } }
  }
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      commitContributionsByRepository(maxRepositories: 100) {
        contributions(first: 100) { nodes { occurredAt commitCount } }
      }
    }
  }
}
```

`$prQuery = "is:pr is:merged author:{login} -user:{login} sort:created-asc"`, montada apenas depois da validação do login (RF-01). Validar na Fase 0 se o qualificador `sort:` é respeitado no `search` do GraphQL. Se não for, paginar e ordenar no servidor.

### 6.6 Orçamento de rate limit

| Item | Valor |
|---|---|
| Limite primário GraphQL (PAT) | 5.000 pontos/hora |
| Custo estimado de Q1 | ~1–3 pontos (*a medir na Fase 0* via `rateLimit.cost`) |
| Custo estimado de Q2 | ~1–2 pontos |
| Custo estimado de Q3 | ~2–5 pontos |
| Capacidade fria estimada (v1) | ~1.000+ perfis novos por hora |
| Capacidade com cache | Ilimitada para perfis já vistos (CDN + Redis) |

**Proteções:**

1. **Leitura do orçamento:** cada resposta atualiza `gh:budget` (`remaining`, `resetAt`) no Redis.
2. **Degradação em três níveis:**

   | `remaining` | Modo | Comportamento |
   |---|---|---|
   | > 30% | Normal | TTL fresco de 6 h |
   | 10–30% | Econômico | TTL fresco sobe para 24 h; Q3 é adiada; atualização forçada desabilitada |
   | < 10% | Somente cache | Serve qualquer snapshot (mesmo velho). Perfil novo → JSON `503` com `Retry-After`; imagem → card "Na fila, volte em X min" |

3. **Limites secundários do GitHub:** no máximo 10 requisições simultâneas ao GitHub por instância; *retry* com *backoff* exponencial e *jitter* respeitando `Retry-After` (até 2 tentativas).
4. **Single-flight:** `SET lock:{login} NX EX 30` evita que 50 acessos simultâneos ao mesmo login virem 50 chamadas ao GitHub. Quem não pega o lock consulta o snapshot por até 5 s.
5. **Rate limit próprio por IP:** 30 gerações de cache frio por minuto por IP; respostas servidas do cache não contam.
6. **Cache negativo:** usuários inexistentes e organizações ficam em cache por 1 h, o que barra *scans* de nomes aleatórios.
7. **Proibido** rodar vários tokens em paralelo para contornar o limite (viola os termos do GitHub). A escala vem dos tokens OAuth dos próprios usuários, na Fase 3.

---

## 7. Modelo de dados e estratégia de cache

### 7.1 Princípio

Guardamos o **snapshot bruto normalizado** do GitHub e **derivamos o card a cada requisição**. A derivação é pura e leva menos de 5 ms. Assim, mudar uma fórmula não exige buscar os dados de novo: basta subir `RULES_VERSION`.

### 7.2 Tipos

```ts
// Snapshot: o que veio do GitHub, normalizado (schemaVersion versiona este formato)
interface GithubSnapshot {
  schemaVersion: 1;
  fetchedAt: string;            // ISO
  githubId: number;             // databaseId — estável a renomeações
  login: string;
  name: string | null;
  avatarUrl: string;
  createdAt: string;
  followers: number;
  repoTotalCount: number;
  partialData: boolean;
  repos: Array<{
    name: string;
    stars: number;
    isArchived: boolean;
    createdAt: string;
    pushedAt: string;
    primaryLanguage: string | null;
    languages: Array<{ name: string; color: string | null; bytes: number }>;
  }>;
  lastYear: ContributionTotals & { calendar: Array<{ date: string; count: number }> };
  currentYear: ContributionTotals;
}

interface ContributionTotals {
  commits: number; prs: number; reviews: number; issues: number; reposCreated: number;
}

interface HistorySnapshot {           // Q2
  fetchedAt: string;
  years: Record<number, ContributionTotals>;
}

interface AchievementsSnapshot {      // Q3 (Fase 2)
  fetchedAt: string;
  externalMergedPRs: number;
  firstExternalPR: { url: string; repo: string; mergedAt: string } | null;
  commitDays: Array<{ date: string; commits: number }>; // agregado por dia
}

// Card: derivado, nunca persistido
interface CardModel {
  rulesVersion: string;
  login: string; name: string | null; avatarUrl: string;
  serial: string;                      // ex. "#04F2" = hash(githubId)
  type: ElementType;
  stats: { poder: number; constancia: number; velocidade: number;
           sinergia: number; versatilidade: number; carisma: number };
  ovr: number;
  rarity: { tier: 'comum' | 'rara' | 'lendaria'; score: number };
  evolution: { xp: number; stage: Stage; nextStageXp: number | null };
  codex: CodexEntry[];
  badges: Badge[];                     // Fase 2
  flags: { emptyProfile: boolean; partialData: boolean; stale: boolean };
  raw: Record<string, number>;         // valores brutos para os tooltips
}

interface BattleResult {
  rulesVersion: string;
  a: string; b: string;
  typeAdvantage: 'a' | 'b' | null;
  rounds: Array<{ stat: StatKey; a: number; b: number; aEff: number; bEff: number;
                  winner: 'a' | 'b' | 'empate'; narration: string }>;
  score: { a: number; b: number };
  winner: 'a' | 'b' | 'empate';
  decidedBy: 'rodadas' | 'soma' | 'xp' | 'empate-tecnico';
}
```

### 7.3 Chaves no Redis

| Chave | Conteúdo | TTL | Observação |
|---|---|---|---|
| `snap:v1:{login}` | `GithubSnapshot` | 7 d | "Fresco" por 6 h (24 h no modo econômico). Entre 6 h e 7 d é servido como velho, com atualização em segundo plano |
| `hist:v1:{login}` | `HistorySnapshot` | 30 d | Anos passados quase não mudam |
| `ach:v1:{login}` | `AchievementsSnapshot` | 24 h | Fase 2 |
| `neg:{login}` | `"404"` ou `"org"` | 1 h | Cache negativo |
| `lock:{login}` | id da requisição | 30 s | Single-flight |
| `refresh:{login}` | `1` | 10 min | Cooldown do "Atualizar agora" |
| `optout:id:{githubId}` | `1` | sem TTL | Fonte da verdade do opt-out |
| `optout:login:{login}` | `githubId` | sem TTL | Índice para checagem rápida |
| `gh:budget` | `{remaining, resetAt}` | até `resetAt` | Controle de degradação |
| `rl:*` | janelas do `@upstash/ratelimit` | 1 min | Por IP |

O tamanho típico de um snapshot é de 30–60 KB de JSON. Acima de 100 KB, comprimir com gzip antes de gravar.

### 7.4 Cache HTTP (CDN e camo do GitHub)

| Recurso | `Cache-Control` |
|---|---|
| Imagem do card (sucesso) | `public, max-age=14400, s-maxage=21600, stale-while-revalidate=86400` |
| Imagem de erro ou "na fila" | `public, max-age=300` |
| JSON do card | `public, s-maxage=3600, stale-while-revalidate=21600` |
| JSON de batalha / imagem OG | `public, s-maxage=3600, stale-while-revalidate=86400` |
| Páginas HTML `/u/*` | ISR com revalidação de 1 h |

- `ETag = hash(snapshot.fetchedAt + RULES_VERSION + parâmetros normalizados)`.
- Parâmetros de query são **normalizados e validados** (valores desconhecidos → 400), para impedir que variações arbitrárias explodam a chave de cache.
- **Invalidação:** respostas recebem a *cache tag* `card:{login}`. Após um refresh forçado ou um opt-out, a tag é invalidada na CDN. Mudanças em `RULES_VERSION` são invalidadas no deploy.

### 7.5 Banco relacional (Fase 3)

```
accounts       (github_id PK, login, created_at, opted_in_ranking bool)
collections    (owner_github_id FK, collected_github_id, collected_at,
                rarity_at_capture, rules_version, PK(owner, collected))
badge_awards   (github_id, badge_id, awarded_at, PK(github_id, badge_id))
battles        (id, a_github_id, b_github_id, winner, rules_version, created_at)
```

---

## 8. Rotas e endpoints

### 8.1 Páginas

| Rota | Descrição | Fase |
|---|---|---|
| `/` | Home: campo de username sobre uma mesa com o baralho e a sua carta, e logins de exemplo | v1 |
| `/u/{login}` | Página do card | v1 |
| `/u/{login}/codex` | Codex de Linguagens | 2 |
| `/u/{login}/evolution` | Linha do tempo | 2 |
| `/battle` | Formulário com dois usernames | v1 |
| `/battle/{a}/{b}` | Resultado. Usa dois segmentos porque logins podem conter hífen, o que tornaria `a-vs-b` ambíguo | v1 |
| `/match/{id}` | Luta ao vivo: mesa de desafio, treino contra o computador, rodadas de 15 s e revelação simultânea (`specs/live-match`) | v1 |
| `/readme` | Gerador de embed e GitHub Action | v1 |
| `/about` | "Como calculamos" | v1 |
| `/privacy` | Política e opt-out | v1 |

### 8.2 Imagens

| Método e rota | Parâmetros | Resposta |
|---|---|---|
| `GET /card/{login}.svg` | `theme=dark\|light` (padrão `dark`), `lang=pt\|en` (padrão `pt`), `layout=card\|compact` (`compact` na Fase 2) | SVG 400×560 |
| `GET /card/{login}.png` | os mesmos + `scale=1\|2` (padrão 2) | PNG 800×1120 (escala 2) |
| `GET /battle-img/{a}/{b}.png` | `lang` | PNG 1200×630 (OG) |

**Erros em imagens** retornam **200 com um card de erro** (usuário não encontrado, organização, opt-out, na fila) e o cabeçalho `X-DevDeck-Error: <CODE>`. Uma imagem quebrada no README é pior do que um card explicando o problema.

### 8.3 API JSON (`/api/v1`)

| Método e rota | Descrição | Fase |
|---|---|---|
| `GET /api/v1/users/{login}` | `CardModel` | v1 |
| `GET /api/v1/users/{login}/codex` | Espécies, catálogo e progresso | 2 |
| `GET /api/v1/users/{login}/timeline` | XP e estágio por ano | 2 |
| `GET /api/v1/users/{login}/badges` | Conquistas obtidas e bloqueadas | 2 |
| `POST /api/v1/users/{login}/refresh` | Força atualização (cooldown de 10 min por login, bloqueado no modo econômico) → `202` | v1 |
| `GET /api/v1/battle?a={a}&b={b}` | `BattleResult` | v1 |
| `POST /api/v1/matches` | `{ mode: "desafio" }` ou `{ mode: "treino", opponent }` → `MatchView` | v1 |
| `GET /api/v1/matches/{id}` · `POST .../join` · `POST .../play` `{ card }` · `POST .../ping` | `MatchView` do usuário, mais `now` | v1 |
| `GET /api/v1/realtime/token?match={id}` | Token do Ably só de leitura do canal da partida | v1 |
| `POST /api/v1/me/optout` / `DELETE /api/v1/me/optout` | Opt-out / opt-in da conta logada | v1 |
| `GET /api/health` | Estado do Redis e orçamento do GitHub | v1 |

**Formato de erro:**

```json
{ "error": { "code": "USER_NOT_FOUND", "message": "Não encontramos @fulano no GitHub." } }
```

| Código | HTTP | Quando |
|---|---|---|
| `INVALID_LOGIN` | 400 | Falha no regex de RF-01 |
| `INVALID_PARAM` | 400 | Parâmetro de query desconhecido ou inválido |
| `OPTED_OUT` | 403 | A pessoa removeu o próprio card |
| `USER_NOT_FOUND` | 404 | Login inexistente |
| `ORG_NOT_SUPPORTED` | 422 | O login é uma organização |
| `RATE_LIMITED` | 429 | Limite por IP (com `Retry-After`) |
| `UPSTREAM_BUDGET_EXHAUSTED` | 503 | Modo "somente cache" sem snapshot (com `Retry-After`) |
| `UPSTREAM_ERROR` | 502 | Falha do GitHub sem snapshot em cache para servir |

Quando há snapshot velho, ele é servido com `X-DevDeck-Cache: STALE` em vez de erro.

### 8.4 GitHub Action (modelo copiável na v1)

```yaml
# .github/workflows/devdeck.yml — no repositório do perfil (<login>/<login>)
name: Atualizar card DevDeck
on:
  schedule:
    - cron: "17 6 * * *"     # diário, 06:17 UTC (evite o minuto 0, que é congestionado)
  workflow_dispatch:
permissions:
  contents: write
jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Baixar card
        run: |
          mkdir -p .github/devdeck
          curl -fsSL --retry 3 --retry-delay 15 \
            "https://devdeck.example/card/${{ github.repository_owner }}.png?theme=dark&lang=pt" \
            -o .github/devdeck/card.png
      - name: Commit se mudou
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add .github/devdeck/card.png
          git diff --cached --quiet || git commit -m "chore: atualiza card DevDeck"
          git push
```

O README então referencia `./.github/devdeck/card.png`. **Dois modos** são oferecidos em `/readme`:

| Modo | Prós | Contras |
|---|---|---|
| **Direto** (`![](https://devdeck.example/card/login.svg)`) | Zero configuração | Depende da nossa disponibilidade e do cache do camo do GitHub |
| **Via Action** | Imagem servida pelo próprio GitHub; independe da nossa disponibilidade; histórico no git | Exige configurar o workflow; agendamentos em repositórios públicos sem atividade por 60 dias são desativados pelo GitHub |

---

## 9. Telas principais

### 9.1 Anatomia do card (400×560)

```
┌──────────────────────────────────────┐
│ ★ RARA                  ⚙️ METAL   61 │ ← raridade · tipo · OVR
│ ┌──────────────────────────────────┐ │
│ │                                  │ │
│ │           [ avatar ]             │ │ ← moldura muda com o estágio
│ │                                  │ │
│ └──────────────────────────────────┘ │
│  Exemplo Dev            @exemplo-dev │
│  KILOBYTE · 4.120 XP ▓▓▓▓▓░░░░ Mega  │ ← estágio e progresso
│ ──────────────────────────────────── │
│  ⚔️ PODER          52 ████████░░░░░  │
│  🛡️ CONSTÂNCIA     55 ████████░░░░░  │
│  ⚡ VELOCIDADE     84 ████████████░  │
│  🤝 SINERGIA       70 ██████████░░░  │
│  🧠 VERSATILIDADE  50 ███████░░░░░░  │
│  ✨ CARISMA        48 ███████░░░░░░  │
│ ──────────────────────────────────── │
│  ● Rust Nv4  ● Go Nv3  ● Shell Nv2   │ ← top 3 espécies
│  🥇 🥈 🥉 (Fase 2: conquistas)        │
│  #04F2 · devdeck · rules@2026.1      │
└──────────────────────────────────────┘
```

### 9.2 Telas

| Tela | Elementos principais | Estados |
|---|---|---|
| **Home** `/` | Uma tela só: título, campo `github.com/ [_____]` com "Gerar minha carta" e três logins de exemplo, ao lado de uma mesa sobre o campo de caracteres das batalhas. O baralho e a sua carta são distribuídos na entrada; a placa da carta mostra o login enquanto você digita e cada letra ondula no campo. Ao enviar, o login se espalha pelo campo antes de abrir `/u/{login}`; passar por um exemplo levanta a carta do topo do baralho com o nome, e o clique a puxa para a mesa. Rodapé de uma linha com crédito, Batalhas, README, Como calculamos e Privacidade | Validação inline do login (a carta balança), buscando, movimento reduzido sem animação |
| **Card** `/u/{login}` | A mesa da home: a carta chega virada com o login na placa e vira quando os dados chegam, com uma onda no campo de caracteres (dourada na lendária). Enquanto espera, ao lado, a lista do que está sendo lido no GitHub (perfil, repositórios, contribuições e anos anteriores), com os números assim que chegam. Depois, a ficha: raridade, tipo, estágio, OVR, os seis stats e o Codex, cada linha com o valor e de onde ele vem; um clique abre a explicação no lugar, com link para a fórmula em `/about`. Sob a carta: **Virar a carta**, **Guardar no deck** (com login), **Desafiar** e **Pôr no README** | Lendo (carta virada respirando, login ondulando no campo), erro (carta descartada, motivo e campo para outro login), parcial, anos anteriores indisponíveis, movimento reduzido sem animação |
| **Batalha** `/battle/{a}/{b}` | Dois cards frente a frente; indicador de vantagem de tipo; 6 rodadas reveladas em sequência (pode pular); placar; narração; botões "Revanche invertida" e "Compartilhar" | Um dos lados inválido ou com opt-out; espelho |
| **README** `/readme` | Preview ao vivo; seletores de tema, idioma e modo (direto ou Action); snippet Markdown com texto alternativo; YAML da Action com botão de copiar | — |
| **Codex** (Fase 2) | Grade numerada #001–#080: descobertas coloridas com emblema e nível, não descobertas em silhueta "???"; filtro por tipo; barra "12/80 espécies"; ficha da espécie ao clicar | Codex vazio |
| **Evolução** (Fase 2) | Slider por ano mostrando o card no fim de cada ano; barras de XP por ano; marcos ("Virou Megabyte em 2019") | Conta nova (1 ano) |
| **Privacidade** | Quais dados usamos e por quanto tempo; botão "Entrar com GitHub para remover meu card" | Opt-out confirmado e opção de desfazer |

### 9.3 Estados especiais do card

| Situação | Card exibido |
|---|---|
| Perfil vazio (0 repositórios, 0 contribuições) | "Card em branco": estágio Bit, stats zerados, mensagem "Toda lenda começa com um `git init`" |
| Organização | "Organizações ainda não entram no deck. Guildas vêm aí!" |
| Opt-out | "Este dev preferiu ficar fora da coleção" (sem avatar nem nome) |
| Na fila (modo somente cache) | "O GitHub pediu um café. Volte em ~X min" |
| Dados parciais (> 300 repositórios) | Card normal com o selo "dados parciais" |

---

## 10. Riscos e limitações

| ID | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R-01 | **Rate limit do GitHub** estourado em pico de lançamento | Alta | Alto | Cache em 3 camadas, single-flight, degradação em 3 níveis (6.6), cache negativo, limite por IP, e tokens OAuth dos usuários na Fase 3 |
| R-02 | **Dados incompletos ou enganosos**: o GitHub só conta commits no branch padrão com e-mail vinculado; estrelas em repositórios de organização não contam para o usuário; contribuições privadas ficam ocultas | Alta | Médio | Página "Como calculamos" explica as limitações; o card mede atividade pública, não valor; possível crédito por repositórios de org na Fase 3 |
| R-03 | **Perfis sem dados** (contas novas, tudo privado, só em orgs) | Média | Baixo | Card "em branco" divertido; nunca exibir erro |
| R-04 | **Privacidade e LGPD/GDPR**: dados públicos continuam sendo dados pessoais; agregá-los pode incomodar | Média | Alto | Minimização (sem e-mail, localização, empresa ou bio no card); retenção limitada ao TTL do cache; nenhum registro de quem consultou quem; opt-out verificado por login GitHub, com purga de CDN e Redis; política de privacidade publicada; sem rankings de quem não aderiu |
| R-05 | **Uso para assédio ou comparação humilhante** em batalhas | Média | Médio | Narração sempre lúdica, nunca sobre a pessoa; opt-out bloqueia batalhas; nenhum ranking de "piores" |
| R-06 | **Manipulação de stats** (commits automatizados, estrelas compradas) | Média | Baixo | Escala logarítmica, teto de XP por ano, travas de raridade; o jogo não dá prêmios reais |
| R-07 | **Uso indevido como métrica de contratação** | Baixa | Médio | Aviso explícito no site e no README do projeto; sem busca ou filtro de pessoas |
| R-08 | **Marcas registradas**: "Pokémon", "Pokédex" e a estética desses jogos pertencem aos seus titulares; o logo do GitHub e a Octocat têm diretrizes de uso próprias | Média | Alto | Nome e identidade visual originais (DevDeck, Codex, tipos e estágios próprios, emblemas geométricos); nenhum termo ou arte de terceiros na interface; menção ao GitHub apenas como fonte dos dados. Recomenda-se renomear o repositório `pokedev` antes do lançamento público |
| R-09 | **Limitações do Satori**: subconjunto de CSS (flexbox), fontes TTF/OTF (sem WOFF2), emoji e escritas CJK/RTL exigem fontes extras | Alta | Médio | Componente do card escrito para o subconjunto; fonte Noto Sans com subconjuntos carregados por detecção de escrita; emoji como imagens (Twemoji) |
| R-10 | **Cache do camo** atrasa atualizações no README | Alta | Baixo | `max-age` de 4 h; modo via Action recomendado para quem quer controle |
| R-11 | **Plano gratuito da Vercel** proíbe uso comercial e tem limites de execução | Média | Médio | Projeto pessoal (P-02); migrar para o plano Pro (cerca de US$ 20/mês) ou para Cloudflare (plano B) se necessário |
| R-12 | **Mudanças na API do GitHub** ou nos termos de uso | Baixa | Alto | Normalizador isolado com testes de contrato; acompanhar o changelog da API |
| R-13 | **Token vazado** | Baixa | Médio | PAT de conta-robô sem permissões além de leitura pública; variável de ambiente; rotação anual |

---

## 11. Critérios de aceite

Formato: **Dado** / **Quando** / **Então**. Cada critério deve virar ao menos um teste automatizado.

### 11.1 Card do dev (v1)

- **CA-1.1** Dado um usuário válido sem cache, quando acesso `/u/{login}`, então vejo o card com avatar, nome, login, tipo, 6 stats de 0 a 99, OVR, raridade, estágio e até 3 espécies em menos de 4 s (p95).
- **CA-1.2** Dado o snapshot de fixture `exemplo-dev` (seção 4.2), quando as regras são aplicadas, então os stats são exatamente 52/55/84/70/50/48 e o OVR é 61.
- **CA-1.3** Dado `Octocat` e `OCTOCAT`, quando gero os dois cards, então ambos usam a mesma chave de cache e o mesmo card.
- **CA-1.4** Dado um login inválido (`-abc`, `a--b`, 40 caracteres), quando chamo a API, então recebo `400 INVALID_LOGIN` sem nenhuma chamada ao GitHub.
- **CA-1.5** Dado um login inexistente, então recebo `404 USER_NOT_FOUND`, e uma segunda chamada em menos de 1 h não aciona o GitHub.
- **CA-1.6** Dado o login de uma organização, então recebo `422 ORG_NOT_SUPPORTED` e a imagem correspondente.
- **CA-1.7** Dado um perfil sem repositórios nem contribuições, então vejo o "Card em branco" sem erro.
- **CA-1.8** Dado um card exibido, quando passo o mouse sobre um stat, então vejo a fórmula e o valor bruto.
- **CA-1.9** Dado o mesmo snapshot e a mesma `RULES_VERSION`, quando renderizo duas vezes, então os bytes do PNG são idênticos.

### 11.2 Batalha (v1)

- **CA-2.1** Dados dois usuários válidos, quando acesso `/battle/{a}/{b}`, então vejo 6 rodadas, placar, vencedor e narração.
- **CA-2.2** Para quaisquer `a` e `b`, `batalha(a, b)` é o espelho exato de `batalha(b, a)` (teste de propriedade com 1.000 pares gerados).
- **CA-2.3** Dados os mesmos snapshots, quando repito a batalha, então o resultado e a narração são idênticos.
- **CA-2.4** Dado um tipo com vantagem, então os valores efetivos desse lado são `stat × 1,15` e a vantagem aparece na tela.
- **CA-2.5** Dado um 3×3 em rodadas, então o desempate segue soma → XP → empate técnico, e `decidedBy` reflete o critério usado.
- **CA-2.6** Dado `a == b`, então o resultado é empate com a mensagem de espelho.
- **CA-2.7** Dado que um dos lados fez opt-out, então a batalha não é exibida e aparece a mensagem correspondente.
- **CA-2.8** Dado o link de uma batalha colado no Slack, Discord ou X, então o preview mostra a imagem OG com os dois cards e o resultado.

### 11.3 Raridade (v1)

- **CA-3.1** Os 5 exemplos da tabela 4.4 produzem exatamente as raridades indicadas.
- **CA-3.2** Com `S ≥ 1000` e `A90 = 0`, a raridade é Rara.
- **CA-3.3** Com `S < 1000`, a raridade nunca é Lendária, qualquer que seja o score.
- **CA-3.4** Cada raridade tem acabamento visual distinto no SVG, no PNG e na web, coberto por *golden images*.
- **CA-3.5** (Fase 0) Na amostra de calibração, a distribuição fica dentro de ±5 pontos percentuais da meta 80/17/3.

### 11.4 Codex de Linguagens (v1 parcial, Fase 2 completo)

- **CA-4.1** Um repositório conta para a linguagem X somente se X é a linguagem primária ou representa ≥ 20% dos bytes. Forks nunca contam.
- **CA-4.2** n = 1, 2, 3, 4, 8, 16, 32, 100 repositórios resultam nos níveis 1, 2, 2, 3, 4, 5, 6, 6.
- **CA-4.3** O card mostra as 3 espécies de maior nível (desempate por bytes).
- **CA-4.4** (Fase 2) A tela do Codex exibe todas as espécies do catálogo: descobertas com nível e ficha, não descobertas em silhueta; o progresso "N/80" bate com o número de espécies catalogadas descobertas.
- **CA-4.5** (Fase 2) Uma linguagem fora do catálogo aparece como "não catalogada (#???)" e conta em `L`, mas não no progresso.

### 11.5 Card para o README (v1)

- **CA-5.1** `GET /card/{login}.svg` retorna `image/svg+xml`, 400×560, com o CSP de RNF-09 e nenhuma referência externa (avatar e fontes embutidos).
- **CA-5.2** `GET /card/{login}.png` retorna `image/png` de 800×1120 com `scale=2` e 400×560 com `scale=1`.
- **CA-5.3** Parâmetros fora da lista permitida retornam 400. Combinações válidas são normalizadas na chave de cache.
- **CA-5.4** Respostas de sucesso têm o `Cache-Control` da seção 7.4. Erros retornam 200, imagem de erro, `X-DevDeck-Error` e `max-age=300`.
- **CA-5.5** Colado no README de um repositório de teste, o card aparece renderizado pelo GitHub (via camo), nos temas claro e escuro.
- **CA-5.6** O workflow modelo, executado duas vezes sem mudança nos dados, gera **um** commit na primeira execução e **nenhum** na segunda.
- **CA-5.7** O snippet gerado em `/readme` inclui texto alternativo com login, raridade, tipo e OVR.

### 11.6 Conquistas (Fase 2)

- **CA-6.1** Com 100 commits distribuídos em 7 dias corridos nos últimos 12 meses, `maratona` é concedida. Com 99, não.
- **CA-6.2** Com ≥ 1 PR mergeado em repositório de outro dono, `primeiro-pr` é concedida e exibe repositório e data do primeiro. PRs mergeados apenas em repositórios próprios não contam.
- **CA-6.3** Dados truncados (repositório com mais de 100 dias de commits no ano) nunca concedem `maratona` indevidamente.
- **CA-6.4** O card mostra no máximo 3 conquistas, ordenadas por nível. A página mostra todas, com as bloqueadas em silhueta e a dica correspondente.
- **CA-6.5** Cada conquista da tabela 4.8 tem um teste no limite exato do critério.

### 11.7 Evolução no tempo (v1 parcial, Fase 2 completo)

- **CA-7.1** O XP calculado a partir da fixture histórica é igual ao valor esperado da fórmula de 4.6, incluindo o teto de 5 mil commits por ano.
- **CA-7.2** Nos limites 499/500, 2.499/2.500 etc., o estágio muda exatamente nos limiares.
- **CA-7.3** Cada estágio tem moldura visualmente distinta (golden images), independente da raridade.
- **CA-7.4** (Fase 2) A linha do tempo mostra um ponto por ano desde a criação da conta, com o estágio no fim de cada ano, e os marcos de evolução aparecem no ano correto.
- **CA-7.5** Anos passados não são buscados de novo no GitHub enquanto `hist:v1:{login}` estiver válido.

### 11.8 Transversais (v1)

- **CA-X.1** 50 requisições simultâneas a um login sem cache geram **no máximo 1** chamada Q1 ao GitHub.
- **CA-X.2** Com `remaining` simulado em 5%, um login com snapshot velho é servido com `X-DevDeck-Cache: STALE`, e um login novo recebe 503 com `Retry-After` (JSON) ou o card "na fila" (imagem).
- **CA-X.3** Depois do opt-out, em até 5 min o card, a imagem e as batalhas daquele login exibem o estado de opt-out, e o snapshot é apagado do Redis.
- **CA-X.4** O token do GitHub não aparece em nenhuma resposta, log ou bundle do cliente (verificado por varredura no build).
- **CA-X.5** A página do card passa no axe-core sem violações sérias ou críticas.

---

## 12. Roadmap em fases

Estimativas para 1 pessoa desenvolvendo em meio período.

### Fase 0: Fundação e calibração (1–2 semanas)

- Repositório, CI (lint, typecheck, Vitest), deploy de preview na Vercel, Upstash.
- Cliente GraphQL com Q1/Q2, normalizador e testes de contrato com respostas gravadas.
- Medir o custo real das consultas (`rateLimit.cost`) e validar `sort:` no `search` (Q3).
- Motor de regras (stats, tipo, raridade, Codex, evolução, batalha) com testes.
- **Calibração:** amostra de cerca de 1.000 perfis (dados agregados e descartados após a análise) para ajustar referências e limiares. Publicar `rules@2026.1`.
- **Saída:** `pnpm card <login>` imprime o `CardModel` no terminal.

### Fase 1: MVP público (v1, 3–4 semanas)

- Renderer do card (Satori → SVG/PNG) com raridades, estágios, temas e idiomas, mais golden images.
- Endpoints de imagem e JSON, cache em camadas, single-flight, degradação e limite por IP.
- Páginas: Home, Card, Batalha, README (com o YAML da Action), Sobre e Privacidade com opt-out.
- Imagens OG, observabilidade básica.
- **Critério de saída:** todos os CA de 11.1, 11.2, 11.3, 11.5 e 11.8, mais CA-4.1–4.3 e CA-7.1–7.3 e CA-7.5.

### Fase 2: Coleção e progressão (v1.1, 3 semanas)

- Tela do Codex com catálogo e emblemas gerados.
- Conquistas (Q3) no card e na página.
- Linha do tempo de evolução.
- Layout compacto do card.
- GitHub Action publicada no Marketplace (`devdeck/card-action`).
- **Critério de saída:** CA de 11.4, 11.6 e 11.7 completos.

### Fase 3: Contas e comunidade (v2, 4–6 semanas)

- Login GitHub completo, Postgres, álbum para colecionar cards de outros devs.
- Conquistas permanentes.
- Uso do token OAuth do próprio usuário nas consultas dele (alivia o rate limit global).
- Ranking de batalhas apenas para quem aderir; cards de organização ("guildas").
- Variantes cosméticas (foil, temas sazonais).

### Ideias futuras (sem compromisso)

Batalhas de deck 3×3, trocas de cartas entre contas, eventos sazonais (ex.: Hacktoberfest), widget para sites pessoais.

---

## Apêndice A: Questões em aberto

1. Qual nome definitivo e qual domínio? (Afeta R-08 e as URLs do README.)
2. As "estrelas" devem incluir repositórios de organizações onde a pessoa é a principal contribuidora? (Mais justo, porém mais caro; candidato à Fase 3.)
3. Mostrar a bio do GitHub no card? (Hoje fica de fora por minimização de dados.)
4. Qual a meta de distribuição de raridade após a calibração: manter 80/17/3?

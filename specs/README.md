# Specs do DevDeck

Specs no formato OpenSpec (`<capability>/spec.md`). Seguem a convenção do OpenSpec para projetos em outro idioma: conteúdo em pt-BR e cabeçalhos estruturais e palavras-chave SHALL/MUST em inglês.

DevDeck é um nome provisório (o repositório se chama `pokedev`). O produto gera cards colecionáveis a partir de perfis públicos do GitHub. O card mede atividade pública no GitHub, não o valor ou a competência de alguém.

## Capacidades

| Capacidade | O que cobre | Fase |
|---|---|---|
| [github-ingestion](github-ingestion/spec.md) | Validação de login, consultas ao GitHub, snapshot normalizado | v1 (dados de conquistas: Fase 2) |
| [cache-and-rate-limit](cache-and-rate-limit/spec.md) | Cache em camadas, single-flight, orçamento do GitHub, degradação, limites | v1 |
| [dev-card](dev-card/spec.md) | Stats, OVR, tipo, conteúdo e página do card | v1 |
| [rarity](rarity/spec.md) | Raridade comum, rara ou lendária | v1 |
| [battle](battle/spec.md) | Batalha 1x1 entre devs | v1 |
| [readme-card](readme-card/spec.md) | Imagem SVG/PNG para README e GitHub Action | v1 |
| [privacy-optout](privacy-optout/spec.md) | Opt-out, minimização e uso responsável | v1 |
| [auth](auth/spec.md) | Login com GitHub e sessão | v1 |
| [duel](duel/spec.md) | Duelos com mão secreta, treino e cartel | v1 |
| [deployment](deployment/spec.md) | Vercel, CDN, cache remoto do Next, Redis e Postgres | v1 |
| [dashboard](dashboard/spec.md) | Painel `/me` numa página: carta, duelos esperando resposta, luta e treino, cartel, deck, Codex, evolução e README | v1 |
| [language-codex](language-codex/spec.md) | Espécies de linguagem e níveis | v1 parcial, Fase 2 completo |
| [evolution](evolution/spec.md) | XP, estágios e linha do tempo | v1 parcial, Fase 2 completo |
| [achievements](achievements/spec.md) | Conquistas (badges) | Fase 2 |

## Premissas (a confirmar)

| ID | Premissa |
|---|---|
| P-01 | Sem contas de usuário na v1. O login com GitHub serve apenas para opt-out. |
| P-02 | Projeto pessoal, sem monetização no início (plano Hobby da Vercel). |
| P-03 | Até ~5 mil cards únicos por dia, com picos tratados por degradação controlada. |
| P-04 | Apenas contas de usuário. Organizações ficam para depois. |
| P-05 | Apenas dados que o GitHub expõe publicamente. |
| P-06 | Interface em pt-BR. A imagem do card pode sair em `pt` ou `en`. |
| P-07 | "Atividade recente" são os últimos 90 dias (raridade) e os últimos 365 dias (stats). |
| P-08 | Dias e semanas são calculados em UTC. |
| P-09 | As fórmulas são valores iniciais, versionados em `RULES_VERSION` (inicial `rules@2026.1`) e calibrados na Fase 0 com ~1.000 perfis. |
| P-10 | Nenhum termo, marca ou arte de terceiros ("Pokémon", "Pokédex", Octocat). |

## Glossário de métricas

Repositórios considerados: próprios e que não são fork (arquivados incluídos).

| Símbolo | Significado |
|---|---|
| `S` | Total de estrelas nos repositórios considerados |
| `R` | Quantidade de repositórios considerados |
| `C365`, `PR365`, `REV365`, `ISS365` | Commits, PRs abertos, reviews e issues abertas nos últimos 365 dias |
| `AD365` | Dias com pelo menos uma contribuição nos últimos 365 dias |
| `A90` | Soma das contribuições nos últimos 90 dias |
| `F` | Seguidores |
| `L` | Espécies descobertas no Codex |
| `Y` | Anos completos de conta |
| `normLog(x, ref)` | `min(99, round(99 × ln(1 + x) / ln(1 + ref)))` |
| `normLin(x, ref)` | `min(99, round(99 × x / ref))` |

## Stack de referência

TypeScript, Next.js (App Router), Satori e resvg para as imagens, `@octokit/graphql`, Upstash Redis, Auth.js (provedor GitHub) e Vercel.

O documento [`docs/SPEC.md`](../docs/SPEC.md) traz também a arquitetura, os riscos e o roadmap.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="design/brand/devdeck-logo.svg">
    <img src="design/brand/devdeck-logo-ink.svg" alt="devdeck" height="56">
  </picture>
</p>

<p align="center"><b>Seu GitHub em carta.</b><br>
Stats, raridade e tipo calculados do seu perfil público, e lutas de cartas ao vivo contra outros devs.</p>

<p align="center"><a href="https://devdeck.cotoo.dev">devdeck.cotoo.dev</a></p>

<p align="center"><img src="docs/media/devdeck-tour.gif" alt="A home, o login digitado na carta e a carta real de @torvalds" width="800"></p>

## A carta

Digite um usuário do GitHub e a carta sai na hora, com uma ficha que explica de onde vem cada número.

- **Raridade:** comum, rara ou lendária, por estrelas e atividade recente.
- **Tipo:** vem da linguagem principal e define a cor da carta.
- **Evolução:** a experiência acumulada leva a carta de bit a terabyte.
- **Codex:** cada linguagem usada vira uma espécie, com nível pelos repositórios.
- **Verso:** os seis stats num hexágono e um furo por dia com contribuição no último ano.

## Luta ao vivo

Dois devs na mesma mesa, uma carta por rodada, as duas viram juntas.

<p align="center"><img src="docs/media/match.gif" alt="Uma mesa criada por link, o oponente aceita, contagem e as primeiras rodadas" width="900"></p>

- **Baralho:** 15 cartas geradas da sua carta, 5 de cada elemento. A mão tem 5.
- **Rodada:** 15 segundos para escolher. Teste pega bug, bug derruba deploy, deploy atropela teste. Mesmo elemento, vence o número maior.
- **Vitória:** juntar três cartas de elementos diferentes, ou três do mesmo elemento em linguagens diferentes.
- **Desafio:** crie uma mesa e mande o link. Conta no cartel.
- **Treino:** contra o computador, com a carta de qualquer dev. Não conta no cartel.

O servidor decide cada jogada e só revela a carta do oponente depois que os dois jogaram.

## Painel

<p align="center"><img src="docs/media/painel.gif" alt="O painel com a carta do dev, desafios pendentes e o botão de criar mesa" width="800"></p>

Em `/me`, depois de entrar com o GitHub: a sua carta, os desafios esperando resposta, criar mesa ou treinar, o cartel, as cartas guardadas no deck, o Codex, a evolução e o código para o README.

## A carta no README

<p align="center"><img src="docs/media/card-torvalds.png" alt="Imagem PNG da carta de @torvalds" width="260"></p>

```md
[![Carta devdeck](https://devdeck.cotoo.dev/card/seu-usuario.svg)](https://devdeck.cotoo.dev/u/seu-usuario)
```

PNG ou SVG, tema escuro ou claro, português ou inglês. A página `/readme` também gera uma GitHub Action que baixa a carta uma vez por dia para o próprio repositório.

## Como a carta é calculada

Só dados públicos. As estrelas contam apenas repositórios próprios e sem fork.

| Stat | O que mede | 99 equivale a |
|---|---|---|
| Poder | Impacto | 10 mil estrelas |
| Constância | Regularidade | 250 dias com contribuição no último ano |
| Velocidade | Volume recente | 2 mil commits no último ano |
| Sinergia | Colaboração | 500 PRs, reviews e issues no último ano |
| Versatilidade | Amplitude | 12 linguagens |
| Carisma | Alcance | 10 mil seguidores |

As fórmulas completas estão em [`/about`](https://devdeck.cotoo.dev/about) e nas specs em [`specs/`](specs/README.md).

## Rodar localmente

Precisa de Docker e de um token do GitHub sem nenhuma permissão.

```bash
cp .env.example .env
echo "GITHUB_TOKEN=$(gh auth token)" >> .env
docker compose up -d        # http://localhost:3000
```

O compose sobe o app com o código montado do host, Postgres, Redis e uma ponte compatível com o Upstash.

| Variável | Para quê |
|---|---|
| `GITHUB_TOKEN` | Consultas à API do GitHub |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Login com GitHub. Callback `http://localhost:3000/auth/callback` |
| `AUTH_SECRET` | Assina o cookie de sessão (`openssl rand -base64 32`) |
| `APP_URL` | URL pública, usada no callback em produção |
| `DEV_LOGIN` | Com `1`, fora de produção, `/auth/dev?login=x` entra como qualquer usuário |
| `DATABASE_URL` | Postgres. Sem ele, tudo fica na memória |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Redis. Na Vercel também vale `KV_REST_API_URL` e `KV_REST_API_TOKEN` |
| `ABLY_API_KEY` | Tempo real da luta, chave Root do Ably (`app.chave:segredo`). Sem ela, o navegador consulta o servidor a cada segundo |

Sem Docker: `pnpm install && pnpm dev`. No terminal: `pnpm card torvalds`.

## Testes

```bash
pnpm test        # Vitest
pnpm e2e         # Playwright, com o app rodando
pnpm typecheck
pnpm lint
```

Para incluir os testes no Postgres, defina `TEST_DATABASE_URL=postgres://devdeck:devdeck@127.0.0.1:54329/devdeck_test`.

## Como é feito

Next.js 16, React 19 e TypeScript na Vercel. Satori e resvg geram a imagem da carta. O cache vai em camadas, e o Ably avisa os navegadores durante a luta:

```
CDN da Vercel → cache do Next → Upstash Redis → Neon Postgres → GitHub
```

Detalhes e o passo a passo para publicar em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```
src/
  app/          rotas: home, /u, /battle, /match, /duel, /me, /readme, /about, /card, /api
  components/   carta, mesa, luta, painel e interface
  lib/
    rules/      stats, raridade, evolução, tipos, Codex e regras da luta
    match/      partida ao vivo: motor, Redis, Postgres e Ably
    github/     cliente GraphQL
    card/       montagem e cache da carta
    card-image/ SVG e PNG para o README
db/             esquema do Postgres
specs/          requisitos no formato OpenSpec
e2e/            testes Playwright
```

<p align="center"><sub>Feito por <a href="https://github.com/rouri404">Gabriel Couto</a>, sem afiliação com o GitHub. Os GIFs usam perfis públicos reais; o devdeck compara atividade pública, não o valor de uma pessoa.</sub></p>

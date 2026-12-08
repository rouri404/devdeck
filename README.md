<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="design/brand/devdeck-logo.svg">
    <img src="design/brand/devdeck-logo-ink.svg" alt="devdeck" height="56">
  </picture>
</p>

<p align="center"><b>Seu perfil do GitHub vira uma carta colecionável.</b><br>
Raridade, tipo e golpes calculados dos seus dados públicos. Depois é desafiar outros devs e colar a carta no README.</p>

<p align="center">
  <img src="docs/media/devdeck-tour.gif" alt="Tour do devdeck: a carta em caracteres na abertura, a carta real de um usuário, um duelo e o código para o README" width="800">
</p>

<p align="center"><a href="docs/media/devdeck-tour.mp4">Ver o tour em vídeo</a> · <a href="#rodar-localmente">Rodar localmente</a> · <a href="#como-a-carta-é-calculada">Como a carta é calculada</a></p>

---

## A carta

Digite qualquer usuário do GitHub e a carta sai na hora. A frente mostra o estágio, a raridade, o OVR, os dois golpes mais fortes e uma ilha isométrica com um prédio por linguagem, na altura do nível dela no Codex. No verso ficam os seis stats num hexágono e o último ano em furos: um furo por dia com contribuição.

<p align="center"><img src="docs/media/card.gif" alt="Gerando a carta de um usuário, inclinando e virando para o verso" width="720"></p>

- **Raridade visível sem passar o mouse:** comum é fosca, rara tem a arte holográfica, lendária tem moldura dourada e arte de ponta a ponta.
- **Tipo da carta:** vem da linguagem principal e tinge a carta inteira, da faixa do nome ao papel.
- **Evolução:** a experiência acumulada desde o primeiro ano no GitHub leva a carta de bit a terabyte.
- **Codex de linguagens:** cada linguagem usada vira uma espécie, com nível pelos repositórios.

## Batalhas

Monte uma mão com três stats, na ordem das rodadas, e desafie qualquer dev. Antes de jogar você vê a carta do oponente, os stats mais fortes dele e qual stat da sua mão contra-ataca cada um.

<p align="center"><img src="docs/media/battle.gif" alt="Montando a mão, conhecendo o oponente e assistindo ao duelo" width="720"></p>

- **Desafio:** o oponente recebe um aviso na barra e responde com a própria mão, sem ver a sua. O resultado entra no cartel dos dois.
- **Treino:** o oponente joga no automático com os três maiores stats e nada entra no cartel.
- **Cada rodada:** vantagem de tipo multiplica por 1,15, contra-ataque por 1,2 e quem venceu a rodada anterior ganha embalo de 1,05. Empate nas rodadas decide pela soma, depois pelo XP.
- **Replay:** as cartas se chocam, os valores sobem do base ao final e a narração conta a rodada. Tudo respeita a opção de reduzir movimento do sistema.

## A carta no README

A página `/readme` gera o código para colar no seu perfil e uma GitHub Action que baixa a carta uma vez por dia para o próprio repositório. Assim o README não depende do devdeck estar no ar.

<p align="center"><img src="docs/media/card-torvalds.png" alt="Imagem PNG da carta gerada pelo devdeck" width="260"></p>

```md
[![Carta devdeck de @seu-usuario](./.github/devdeck/card.png)](https://seu-dominio/u/seu-usuario)
```

A imagem sai em PNG ou SVG, em tema escuro ou claro, em português ou inglês:

```
/card/{login}.png?theme=light&lang=en
/card/{login}.svg
```

## Como a carta é calculada

Só dados públicos do GitHub. As estrelas contam apenas repositórios próprios e sem fork, para que um PR num projeto famoso não vire poder emprestado. Commits, PRs e reviews contam em qualquer repositório público.

| Stat | O que mede | 99 equivale a |
|---|---|---|
| Poder | Impacto | 10 mil estrelas nos seus repositórios |
| Constância | Regularidade | 250 dias com contribuição no último ano |
| Velocidade | Volume recente | 2 mil commits no último ano |
| Sinergia | Colaboração | 500 PRs, reviews e issues no último ano |
| Versatilidade | Amplitude | 12 linguagens |
| Carisma | Alcance | 10 mil seguidores |

- **OVR:** média ponderada. Poder 25%, constância 20%, velocidade 20%, sinergia 15%, versatilidade 10% e carisma 10%.
- **Raridade:** combina estrelas (60%) e contribuições dos últimos 90 dias (40%). Lendária exige pelo menos mil estrelas e 30 contribuições nos últimos 90 dias.
- **Estágios:** bit, byte (500 xp), kilobyte (2.500), megabyte (10 mil), gigabyte (30 mil) e terabyte (75 mil).
- **Tipos:** cada um vence o seguinte no anel metal → corporativo → mobile → web → script → dados → lambda → metal.

Todas as fórmulas estão na página `/about` do app e nas specs em [`specs/`](specs/README.md).

## Rodar localmente

Você precisa de Docker e de um token do GitHub. O token só lê dados públicos, então um fine-grained token sem nenhuma permissão basta.

```bash
cp .env.example .env
echo "GITHUB_TOKEN=$(gh auth token)" >> .env   # ou cole o seu token
docker compose up -d                           # http://localhost:3000
```

O compose sobe o app em modo de desenvolvimento, com o código montado do host, mais um Postgres, um Redis e uma ponte HTTP compatível com o Upstash. O esquema do banco é aplicado sozinho antes do app subir. Para a imagem de produção, use `docker compose up -d web` (as duas usam a porta 3000, então uma de cada vez).

### Variáveis

| Variável | Para quê |
|---|---|
| `GITHUB_TOKEN` | Consultas à API do GitHub |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Login com GitHub. Crie um OAuth App com o callback `http://localhost:3000/auth/callback` |
| `AUTH_SECRET` | Assina o cookie de sessão. Gere com `openssl rand -base64 32` |
| `APP_URL` | URL pública do app, usada no callback em produção |
| `DEV_LOGIN` | Com `1`, fora de produção, `/auth/dev?login=x` entra como qualquer usuário |
| `DATABASE_URL` | Postgres com duelos, usuários e a última carta de cada dev. Sem ele, duelos ficam na memória do servidor |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Cache, locks e cota de duelos. Na Vercel também vale `KV_REST_API_URL` e `KV_REST_API_TOKEN`. Sem eles, o cache fica na memória |
| `ABLY_API_KEY` | Avisos em tempo real da luta ao vivo. Use a chave Root do app no Ably (`app.chave:segredo`). Sem ela, o navegador consulta o servidor a cada segundo |

O login não pede nenhuma permissão e o token do usuário não é guardado.

### Sem Docker

```bash
pnpm install
pnpm dev
```

### Linha de comando

```bash
pnpm card torvalds           # a carta no terminal
pnpm card torvalds --json    # o modelo completo
docker compose run --rm card torvalds
```

## Publicar na Vercel

O projeto já vem pronto para o plano Hobby: `vercel.json` com a região de São Paulo e a migração do banco antes de cada build. Instale **Neon** e **Upstash Redis** pelo marketplace da Vercel, adicione as variáveis do GitHub e faça o deploy. O passo a passo e o motivo de cada camada de cache estão em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```
CDN da Vercel → cache do Next (use cache: remote) → Upstash Redis → Neon Postgres → GitHub
```

## API

| Rota | Retorna |
|---|---|
| `GET /api/v1/users/{login}` | A carta em JSON |
| `GET /api/v1/battle?a={login}&b={login}` | Uma batalha simulada entre duas cartas |
| `GET /card/{login}.png` / `.svg` | A imagem da carta |

Erros seguem o formato `{ "error": { "code", "message" } }`, com `Retry-After` quando o GitHub limita as consultas.

## Testes

```bash
pnpm test        # Vitest: regras, cliente do GitHub, cache, duelos
pnpm e2e         # Playwright no computador e no celular, com o app rodando
TEST_DATABASE_URL=postgres://devdeck:devdeck@127.0.0.1:54329/devdeck_test pnpm test   # inclui os testes no Postgres
pnpm typecheck
pnpm lint
```

## Como é feito

- **Next.js 16** com Cache Components, **React 19** e **TypeScript**.
- **Satori** e **resvg** geram o SVG e o PNG da carta.
- **CDN da Vercel** guarda a imagem e o JSON da carta por 6 horas, e serve a versão velha por até 7 dias enquanto atualiza.
- **Redis** via API REST do Upstash guarda as cartas por 6 horas, com um lock por login para que cada perfil seja buscado no GitHub uma vez só, mesmo com pedidos simultâneos.
- **Postgres** guarda duelos, usuários e a última carta de cada dev, que volta quando o Redis perde a chave ou o GitHub limita as consultas.
- A arte da carta, a ilha isométrica e o hexágono de stats são SVG gerado no servidor, sempre igual para o mesmo perfil.

```
src/
  app/          rotas: home, /u, /battle, /duel, /readme, /about, /card, /api
  components/   carta, duelo, batalha, home e interface
  lib/
    rules/      stats, raridade, evolução, tipos, Codex, duelo e narração
    github/     cliente GraphQL e normalização
    card/       montagem da carta, arte e cache compartilhado
    card-image/ SVG e PNG para o README
    duel/       desafios, respostas, cartel e o repositório no Postgres
    store/      cliente do Redis e conexão com o Postgres
db/             esquema do Postgres
specs/          requisitos no formato OpenSpec
design/         logo e mockup original
e2e/            testes Playwright
```

<p align="center"><sub>Os GIFs usam perfis públicos reais do GitHub. O devdeck compara atividade pública, não o valor de uma pessoa.</sub></p>

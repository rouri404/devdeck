# Arquitetura na Vercel

O devdeck roda na Vercel no plano Hobby, com Postgres do Neon e Redis do Upstash, os dois instalados pelo marketplace da Vercel e com plano gratuito. A regra que guia tudo: o GitHub é a fonte mais cara e mais lenta, então cada pedido tenta parar na camada mais próxima do usuário.

```mermaid
flowchart TB
  U[Navegador] --> CDN
  CAMO[README no GitHub<br/>via proxy camo] --> CDN
  CDN[CDN da Vercel<br/>Vercel-CDN-Cache-Control<br/>tags card:login] -->|miss ou velho| FN
  FN[Função Next.js<br/>Fluid compute, gru1] --> NC
  NC[Cache do Next<br/>use cache: remote<br/>tags card, duels, duel, deck] -->|miss| R
  R[(Upstash Redis<br/>cartas frescas, histórico,<br/>locks, cotas)] -->|miss| PG
  PG[(Neon Postgres<br/>última carta conhecida,<br/>duelos, usuários)] -->|miss ou com mais de 6 h| GH[GitHub GraphQL]
```

## As camadas

| Camada | O que guarda | Tempo | Sobrevive a deploy | Invalidação |
|---|---|---|---|---|
| Navegador e camo | Imagem e JSON | 1 h (imagem), 5 min (JSON) | — | Só pelo tempo |
| CDN da Vercel | Imagem PNG/SVG da carta, JSON da API | Fresca por 6 h, servida velha por mais 7 dias (imagem) ou 1 dia (JSON) enquanto atualiza | Sim | Tag `card:{login}` |
| Cache do Next (`use cache: remote`) | Snapshot e histórico do GitHub, listas de duelos, cartel, duelo por id | Snapshot 6 h; duelos 1 dia | Não | `updateTag` nas ações do duelo |
| Upstash Redis | Snapshot (fresco 6 h, guardado 7 dias), usuário inexistente (1 h), histórico (30 dias), lock por login, cota diária, existência de duelo | Por chave | Sim | Expiração |
| Neon Postgres | Última carta conhecida de cada login, histórico por conjunto de anos, duelos, usuários | Para sempre | Sim | Escrita nova |

### Por que cada uma existe

- **CDN:** as imagens da carta são o endereço mais acessado, porque cada visita a um README no GitHub passa pelo proxy camo. Na CDN, a imagem não chega a acordar uma função.
- **Cache do Next remoto:** na Vercel, cada instância da função tem memória própria e curta. O `use cache: remote` usa o Runtime Cache da Vercel, compartilhado entre as instâncias da região, então a página da carta e o hub de batalhas não vão ao Redis a cada visita. Fora da Vercel ele vira um cache em memória, o mesmo do `use cache`.
- **Redis:** sobrevive a deploys, que zeram o cache do Next. Também guarda o que precisa ser atômico entre instâncias: o lock que garante uma busca no GitHub por login e a cota de 20 duelos por dia.
- **Postgres:** é a fonte de verdade dos duelos e dos usuários, e a reserva das cartas. Se o Redis perder uma carta (por limite de memória do plano gratuito) ou o GitHub limitar as consultas, a carta sai do banco.

## Caminho de uma carta

1. A CDN responde se tiver a imagem ou o JSON.
2. Na função, o cache do Next responde se tiver o snapshot.
3. O Redis responde se o snapshot tiver menos de 6 horas.
4. Senão, a função pega o lock do login no Redis. Quem não pega espera até 5 segundos pelo resultado de quem pegou.
5. O Postgres responde se tiver a carta com menos de 6 horas e repõe o Redis.
6. Senão, o GitHub é consultado. A carta nova vai para o Redis e para o Postgres.
7. Se o GitHub falhar ou limitar, a carta mais recente entre Redis e Postgres é servida.

## Caminho de um duelo

- **Criar:** a cota diária é contada no Redis. O duelo é gravado no Postgres, e as tags `duels:{desafiante}` e `duels:{desafiado}` são invalidadas para o hub e o aviso na barra mostrarem o duelo na hora.
- **Responder:** o Postgres conclui o duelo com `update ... where status = 'pendente' and expires_at > agora`. Duas respostas simultâneas viram uma vitória e um "esse duelo já foi jogado", sem lock no Redis. As tags do duelo e dos dois devs são invalidadas.
- **Abrir `/duel/{id}`:** o proxy confere se o duelo existe. A resposta fica no Redis por 30 dias (ou 60 segundos quando não existe), então o banco não é consultado a cada visita.
- **Cartel:** é contado pelo banco a partir dos duelos concluídos. Não há contador separado que possa ficar diferente dos duelos.

## Caminho de uma luta ao vivo

- **Estado:** a partida fica no Redis em `match:{id}` por 1 hora. Cada ação pega a trava `match-lock:{id}` (`SET NX`, 5 s), aplica a regra pura de `src/lib/match/engine.ts` e salva. Duas jogadas no mesmo instante esperam a vez, então a rodada resolve uma vez só.
- **Prazos sem processo ligado:** o prazo de 15 s e o abandono de 30 s são resolvidos na próxima chamada de qualquer jogador. O navegador manda `ping` a cada 10 s e quando o relógio dele zera.
- **Fim:** a luta terminada é gravada uma vez na tabela `matches`. Luta expirada não grava.
- **Tempo real:** com `ABLY_API_KEY`, cada mudança publica `{ version }` no canal `devdeck:match:{id}`. O navegador assina pelo SSE do Ably com um token só de leitura e, a cada aviso, busca o próprio estado na API. O aviso nunca carrega cartas. Sem a chave, o navegador consulta a API a cada segundo.

## Quando algo cai

| Fora do ar | O que acontece |
|---|---|
| GitHub ou limite de consultas | Cartas já vistas continuam saindo, velhas, do Redis ou do Postgres. Perfis nunca vistos mostram a mensagem de limite |
| Redis | Cartas vêm do Postgres ou do GitHub, sem lock. A cota diária fica liberada e a existência de duelos é conferida direto no banco até ele voltar |
| Postgres | Cartas continuam pelo Redis e pelo GitHub. Duelos ficam indisponíveis |
| Sem `DATABASE_URL` ou sem Redis configurado | O app roda com tudo em memória. Serve para desenvolvimento, não para produção |

## Esquema do banco

Em [`db/schema.sql`](../db/schema.sql). As tabelas são `users`, `cards`, `card_histories`, `duels`, `matches` e `decks`, todas com logins em minúsculas. O esquema é idempotente: `pnpm db:migrate` pode rodar em todo build.

## Subir na Vercel

1. Importe o repositório na Vercel, ou rode `vercel link` na pasta.
2. No marketplace da Vercel, instale **Neon** e **Upstash Redis** no plano gratuito, os dois na região de São Paulo, para ficarem perto da função (`regions: ["gru1"]` no `vercel.json`). A Vercel cria sozinha `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
3. Crie um OAuth App no GitHub com o callback `https://seu-dominio/auth/callback`.
4. Em Settings → Environment Variables, adicione `GITHUB_TOKEN`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `AUTH_SECRET`, `APP_URL` e `ABLY_API_KEY` (a chave Root do app no Ably, no formato `app.chave:segredo`). `DEV_LOGIN` fica de fora em produção.
5. Faça o deploy. O build roda `pnpm db:migrate` antes de `pnpm build`, então o esquema é criado no primeiro deploy.

O plano Hobby da Vercel não permite uso comercial. Se o devdeck passar a ganhar dinheiro, o caminho é o plano Pro.

## Limites conhecidos

- **CDN sem purga automática:** a carta da CDN só muda quando passa o tempo de 6 horas. Quando o opt-out existir, ele precisa chamar `invalidateByTag("card:{login}")` de `@vercel/functions` junto com `revalidateTag`.
- **Deploy zera o cache do Next:** é intencional no Next 16. O Redis e o Postgres seguram a carga logo depois de cada deploy.
- **Cartel sem cache próprio no banco:** a contagem é uma consulta com índice, cacheada pelo Next por 1 dia e invalidada a cada duelo. Com muitos milhares de duelos por dev, vale uma tabela de totais.

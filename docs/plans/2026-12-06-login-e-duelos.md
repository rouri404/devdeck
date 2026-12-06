# Login com GitHub e duelos

## Decisões
- Login: OAuth do GitHub feito à mão (sem dependência). Sessão em cookie `dd_session` assinado com HMAC-SHA256 (`AUTH_SECRET`), 30 dias. Escopo vazio: só dados públicos.
- Envs: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `AUTH_SECRET`. Sem elas o botão "Entrar" explica que o login não está configurado.
- `DEV_LOGIN=1` libera `/auth/dev?login=x` só fora de produção, para testar sem app OAuth.
- Armazenamento: cliente REST mínimo do Upstash (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`); sem envs, memória do processo. No compose: `redis` + `srh` (emulador da API REST).
- Nav: links viram componente cliente (scroll-spy em estado React, sem mexer no DOM); usuário entra por `<Suspense>`; home passa a usar o `<Nav>` do React.

## Regras do duelo (`src/lib/rules/duel.ts`)
- Cada lado escolhe uma mão de 3 stats distintos, em ordem. Rodada i: stat i de cada lado.
- Valor efetivo = stat × 1,15 (vantagem de tipo) × 1,2 (contra-ataque) × 1,05 (embalo de quem venceu a rodada anterior).
- Anel de contra-ataque: poder > carisma > sinergia > versatilidade > constância > velocidade > poder.
- Margem < 1 = rodada empatada. Vence quem ganhar mais rodadas; empate → soma dos efetivos; empate → XP; empate → empate.
- Treino: o oponente joga no automático (3 maiores stats, ordem sorteada pelo id do duelo). Não conta no cartel.
- Desafio: fica pendente até o oponente entrar e escolher a mão; expira em 7 dias. Conta no cartel (V/D/E).

## Rotas
- `/auth/github`, `/auth/callback`, `/auth/logout` (POST), `/auth/dev`
- `/battle` hub (regras, formulário, desafios recebidos/enviados, recentes, cartel)
- `/duel/[id]` responder ou ver o replay
- `/battle/[a]/[b]` continua como simulação rápida dos 6 stats

# Luta ao vivo — design

## Intenção

Hoje a batalha entre dois devs é um duelo por escrito: quem desafia escolhe três stats em ordem e envia, o oponente responde quando puder e o resultado sai inteiro de uma vez. O dono quer que a batalha seja uma luta **em tempo real**, como uma partida de cartas: os dois estão online ao mesmo tempo, cada um escolhe a carta da rodada na hora, as duas viram juntas e a decisão da próxima rodada depende do que já aconteceu. A referência é a mecânica de jogos como o Card-Jitsu (elementos em ciclo, revelação simultânea, vitória por combinação), sem copiar nome, personagens, cenário, faixas ou visual de nenhum jogo existente.

## Metas

- Luta ao vivo entre dois usuários logados, por link de desafio.
- Treino ao vivo contra o computador, disponível na hora.
- Revelação simultânea e justa: ninguém vê a carta do outro antes de jogar a sua, nem inspecionando o navegador.
- Funciona na Vercel (plano Hobby) sem servidor sempre ligado.
- Funciona no computador e no celular, com teclado e com "reduzir movimento".

## Fora da v1

- Fila com oponente aleatório.
- Cartas especiais que mudam a regra da rodada.
- Espectadores (feito depois: ver `specs/live-match/spec.md`).
- Ranking ou níveis de jogador.

## Anti-metas

- Parecer uma cópia de um jogo existente (nome, personagens, dojo, faixas, sensei, visual).
- Um dev com stats altos ganhar sempre: o elemento decide antes do número.
- Lógica do jogo no navegador: o servidor decide tudo.

## Restrições

- Next.js 16 do projeto (ler `node_modules/next/dist/docs` antes de usar API).
- Vercel Hobby, região gru1. Redis compartilhado `cotoo-dev-redis` com prefixo `devdeck:`; Neon Postgres.
- Textos em português, secos e curtos. Exclamação só na narração da luta.
- Visual da mesa de batalha atual (`src/components/battle/Table.tsx`, `GlyphField.tsx`, `fx.ts`): grafite, papel como destaque, dourado só para lendária e vencedor, cantos arredondados.
- As regras atuais da carta (stats, raridade, tipo, evolução, Codex) não mudam.

## Abordagens consideradas

1. **Serviço de tempo real (Ably) — escolhida.** O servidor da Vercel valida e guarda; o Ably mantém os WebSockets e avisa os navegadores. Revelação instantânea, presença, plano grátis de sobra (6 milhões de mensagens por mês e 200 conexões simultâneas). Custo: uma conta e uma chave.
2. **Navegador consulta o servidor a cada segundo.** Sem conta nova, mas até 1 s de atraso e cerca de 700 comandos de Redis por partida, num Redis compartilhado com outro projeto.
3. **Conexão longa (SSE) pela função da Vercel.** Sem conta nova, mas a função cai a cada poucos minutos e consulta o Redis sem parar por dentro. Mais frágil e mais cara em Redis que a 2.

A abordagem 2 fica como modo de reserva quando não há chave do Ably (desenvolvimento local e testes).

## Regras da luta (decididas com o dono)

### Cartas

- Cada jogador tem um baralho gerado da própria carta do devdeck e segura **5 cartas** na mão.
- Cada carta tem:
  - **elemento**: `teste`, `bug` ou `deploy`;
  - **número** de 2 a 12, derivado dos stats do dev (mais atividade, números maiores);
  - **linguagem** do Codex do dev, mostrada como a cor da carta.
- Ciclo: **teste pega bug, bug derruba deploy, deploy atropela teste**.

### Rodada

1. Os dois escolhem uma carta da mão, escondida, com **15 segundos**.
2. Se o tempo acabar, o servidor joga uma carta aleatória da mão de quem não escolheu.
3. As duas viram juntas.
4. Vence o elemento que vence no ciclo. Com o mesmo elemento, vence o número maior. Mesmo elemento e mesmo número: empate, ninguém guarda carta.
5. Quem vence guarda a carta vencedora. As duas mãos repõem uma carta do baralho.

### Vitória

Ganha quem juntar primeiro, entre as cartas guardadas:

- três cartas de **elementos diferentes**; ou
- três cartas do **mesmo elemento** em **linguagens diferentes**.

Se os dois baralhos acabarem sem vencedor, a luta empata.

### Abandono

Quem fica mais de **30 segundos** sem conexão durante a luta perde por W.O. O relógio só corre depois que a luta começou. Se os dois somem e ninguém volta, a partida expira no Redis sem resultado: não grava linha no Postgres nem conta no cartel.

## Como achar o oponente

- **Desafio:** um usuário logado cria uma mesa e recebe um link. A mesa só fica aberta enquanto quem criou está na página dela; se ele sair, quem abrir o link vê "Mesa fechada". Quando outro usuário logado abre o link e aceita, os dois veem a mesa montada e a primeira rodada começa depois de uma contagem curta, só com os dois conectados. A mesa expira se ninguém entrar em 10 minutos. Ninguém aceita a própria mesa.
- **Treino:** contra o computador, começa na hora. O computador joga com uma regra simples e não vê a carta do jogador.
- A cota diária atual de 20 duelos por usuário passa a valer para lutas criadas, treino incluído, como já acontece com o treino dos duelos por escrito.
- O treino é gravado no Postgres com o modo `treino`, mas não conta no cartel, como hoje.

## Duelos por escrito

- A criação de novos duelos por escrito sai. Os duelos pendentes continuam podendo ser respondidos até expirarem, e os concluídos continuam visíveis em `/duel/{id}`.
- O cartel (vitórias, derrotas, empates) soma duelos antigos e lutas.
- A simulação sem login `/battle/{a}/{b}` (comparação dos seis stats) continua como está.

## Funcionamento por dentro (decidido)

- **Servidor no comando.** Toda jogada é uma chamada ao servidor, que confere se é a vez, se a carta está na mão e se o prazo não passou, e resolve a rodada.
- **Estado da partida** no Redis durante a luta, com validade curta. **Resultado final** gravado no Postgres numa tabela nova de lutas.
- **Ably só avisa.** O servidor publica eventos no canal da partida ("@ana jogou", "rodada resolvida", "fim"). Nenhum evento traz informação escondida: ao receber um aviso, cada navegador pede ao servidor o próprio estado, que só inclui a própria mão e a carta do oponente depois da revelação.
- **Acesso ao Ably** por token emitido pelo nosso servidor, só de leitura e só nos canais das partidas do usuário. A chave fica só no servidor (`ABLY_API_KEY`).
- **Sem chave do Ably**, o navegador consulta o estado a cada segundo. Desenvolvimento local e testes de ponta a ponta usam esse modo.
- **Ordem de construção:** primeiro a luta completa no modo de consulta, depois a camada do Ably. A conta do Ably ainda não existe; o dono cria e cadastra `ABLY_API_KEY` na Vercel e no `.env`. Se a chave não estiver pronta, a primeira versão pode ir ao ar no modo de consulta.
- **Jogadas atômicas:** duas chamadas ao mesmo tempo não podem resolver a mesma rodada duas vezes nem perder uma carta. O cliente atual de Redis não tem operação atômica de comparar e trocar, então quem constrói acrescenta uma (script ou trava curta).
- **Baralho congelado:** o baralho de cada jogador é gerado da carta no momento em que a luta começa e guardado com a partida; uma atualização da carta durante a luta não muda nada.

## O que fica para quem constrói

- Como gerar o baralho a partir dos stats e do Codex: tamanho (sugestão: 15 cartas, 5 por elemento), quais stats alimentam cada elemento e como espalhar os números de 2 a 12. Restrições: o baralho é determinístico para a mesma carta, e cada elemento precisa ter pelo menos três linguagens diferentes (completar com cores neutras quando o dev tiver menos de três linguagens).
- Ordem de compra do baralho (embaralhado com semente por partida, para que o servidor reproduza).
- Como detectar o prazo de 15 s e o abandono de 30 s sem processo sempre ligado (por exemplo, resolvido na próxima chamada de qualquer jogador, com o navegador avisando quando o seu relógio acaba).
- Regra simples do computador no treino.
- Nomes das rotas (em inglês, como o resto do site), da tabela e dos eventos.
- Layout da mesa ao vivo, animações e textos, dentro da linguagem visual atual.

## Decisões tomadas depois da revisão (a critério de quem escreveu, sem consulta)

- Treino conta na cota e é gravado com modo `treino`, sem contar no cartel, seguindo o comportamento atual dos duelos.
- A mesa de desafio só fica aberta enquanto o criador está nela, e a luta começa com os dois conectados, para ninguém perder por W.O. uma luta que não viu começar.
- Partida abandonada pelos dois expira sem resultado.
- Construção em duas etapas: modo de consulta primeiro, Ably depois.

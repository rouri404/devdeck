# live-match Specification

## Purpose
Transformar a batalha numa luta de cartas em tempo real: dois devs online escolhem uma carta por rodada, as duas viram juntas, e vence quem fechar primeiro uma combinação de elementos. O treino coloca o dev contra o computador, na hora.

## Requirements

### Requirement: Baralho
Cada jogador SHALL lutar com um baralho de 15 cartas gerado da própria carta do devdeck no momento em que a luta começa: 5 cartas de cada elemento (`teste`, `bug`, `deploy`), números de 2 a 12 e a linguagem do Codex como cor. O número de cada elemento MUST vir da média de dois stats (teste: constância e sinergia; bug: velocidade e versatilidade; deploy: poder e carisma), com base `2 + round(média / 99 × 8)` e as cinco cartas em base −2, −1, 0, +1, +2, limitadas a 2..12. Cada elemento MUST ter pelo menos três linguagens, completadas com cores neutras quando o dev tiver menos de três.

#### Scenario: Dev sem linguagens
- **WHEN** o Codex do dev está vazio
- **THEN** o baralho tem 15 cartas e cada elemento tem as linguagens neutro-1, neutro-2 e neutro-3

#### Scenario: Atualização da carta durante a luta
- **WHEN** a carta do dev muda enquanto a luta acontece
- **THEN** o baralho da luta continua o mesmo

### Requirement: Rodada
Cada jogador SHALL segurar 5 cartas e escolher uma em segredo em até 15 segundos; sem escolha, o servidor MUST jogar uma carta aleatória da mão. As duas viram juntas. O elemento decide primeiro (teste vence bug, bug vence deploy, deploy vence teste); com o mesmo elemento vence o número maior; mesmo elemento e mesmo número empatam. Quem vence guarda a carta vencedora; as duas mãos repõem uma carta do baralho.

#### Scenario: Elemento vence número
- **WHEN** um jogador joga teste 2 e o outro joga bug 12
- **THEN** quem jogou teste vence a rodada e guarda a carta

#### Scenario: Tempo esgotado
- **WHEN** um jogador não escolhe carta em 15 segundos
- **THEN** o servidor joga uma carta aleatória da mão dele e a rodada é resolvida

### Requirement: Vitória
Vence quem juntar primeiro, entre as cartas guardadas, três de elementos diferentes ou três do mesmo elemento em linguagens diferentes. Se as mãos e os baralhos acabarem sem vencedor, a luta SHALL empatar.

#### Scenario: Combinação de linguagens
- **WHEN** um jogador guarda teste em TypeScript, teste em Go e teste em Rust
- **THEN** ele vence a luta

### Requirement: Revelação justa
O servidor SHALL decidir todas as jogadas. A API MUST NOT enviar a mão do oponente nem a carta que ele jogou antes de a rodada ser resolvida, e os avisos em tempo real MUST NOT carregar estado da partida.

#### Scenario: Inspecionar a resposta
- **WHEN** o oponente já jogou e o jogador consulta a partida
- **THEN** a resposta diz só que o oponente jogou, sem a carta

### Requirement: Mesa de desafio
Um dev logado SHALL poder criar uma mesa e compartilhar o link. A mesa MUST ficar aberta só enquanto o criador mandar sinal a cada 15 segundos e por no máximo 10 minutos. Outro dev logado aceita e a luta começa depois de 3 segundos. Ninguém aceita a própria mesa.

#### Scenario: Criador saiu
- **WHEN** o criador fecha a página e alguém abre o link 16 segundos depois
- **THEN** a página mostra "Mesa fechada"

### Requirement: Abandono
Durante a luta, quem ficar mais de 30 segundos sem sinal SHALL perder por W.O. Se os dois sumirem, a luta MUST expirar sem resultado e sem entrar no cartel.

#### Scenario: Oponente fecha a aba
- **WHEN** um jogador some por mais de 30 segundos e o outro continua na página
- **THEN** o que ficou vence por W.O.

### Requirement: Treino
Um dev logado SHALL poder lutar ao vivo contra o computador usando a carta de qualquer dev. O computador MUST escolher sem ver a carta do jogador: a carta de maior número entre os elementos que ainda faltam para a combinação dele, ou a maior da mão. O treino conta na cota diária e MUST NOT entrar no cartel.

#### Scenario: Treino começa sozinho
- **WHEN** o dev cria um treino contra @octocat
- **THEN** a contagem começa sem esperar outro jogador

### Requirement: Limites e registro
Mesas e treinos SHALL contar na cota diária de 20 por dev (UTC), a mesma dos duelos. O fim de cada luta MUST ser gravado uma vez no Postgres, e o cartel soma duelos por escrito e lutas de desafio.

#### Scenario: Cota
- **WHEN** um dev tenta criar a 21ª luta do dia
- **THEN** a luta não é criada e a tela mostra "Limite de 20 lutas por dia"

### Requirement: Tempo real
Com `ABLY_API_KEY` no formato `app.chave:segredo`, o servidor SHALL avisar os navegadores pelo canal `devdeck:match:{id}` do Ably, com token que só lê esse canal. Sem a chave, o navegador MUST consultar o estado a cada segundo e mandar sinal a cada 10 segundos.

#### Scenario: Sem chave
- **WHEN** o app roda sem `ABLY_API_KEY`
- **THEN** a luta funciona consultando o servidor a cada segundo

### Requirement: Assistir
Quem abre um desafio sem jogar SHALL poder assistir, com ou sem login. A visão de quem assiste MUST NOT conter cartas da mão nem a carta jogada antes da revelação. Treino não tem plateia. O código da mesa leva à luta enquanto ela está aberta ou em andamento.

#### Scenario: Mesa ocupada
- **WHEN** um terceiro abre o link de uma luta em andamento
- **THEN** vê a mesa ao vivo, com as mãos viradas

### Requirement: Reações
No desafio com tempo real ligado, jogadores e plateia logada SHALL poder mostrar cursor, clicar e mandar emojis pelo canal `devdeck:match:{id}:fx`; sem login só se assiste. Quem recebe MUST aplicar o limite de um clique a cada 400 ms e um emoji a cada 1,5 s (jogador) ou 3 s (plateia), mostrar no máximo 8 cursores da plateia e permitir silenciá-la. Sobre a própria mão, o cursor de um jogador MUST ficar parado no assento.

#### Scenario: Plateia silenciada
- **WHEN** um jogador silencia a plateia
- **THEN** cursores e emojis dela somem só para ele

### Requirement: Revanche e placar da mesa
Com a luta em `fim`, os jogadores SHALL poder pedir revanche na mesma mesa: no desafio a nova luta começa quando os dois pedem; no treino, na hora, contra o mesmo computador. A mesa MUST manter o mesmo id, a mesma URL e o mesmo código, e trocar as mãos por novas. Cada luta além da primeira grava a própria linha em `matches` com o id `{mesa}~{n}`. A mesa MUST guardar o placar da série (vitórias de cada jogador e empates) e mostrá-lo só depois de o vencedor da luta aparecer.

#### Scenario: Série contra o computador
- **WHEN** o jogador vence o treino e pede revanche duas vezes
- **THEN** a URL não muda e o placar mostra as vitórias somadas

#### Scenario: Placar sem adiantar o resultado
- **WHEN** a última rodada ainda está sendo revelada
- **THEN** o placar mostra a série sem a luta em curso

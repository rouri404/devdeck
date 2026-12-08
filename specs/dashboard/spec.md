# dashboard Specification

## Purpose
Dar a quem entrou com o GitHub um painel em `/me` que é o seu lugar na mesa: a própria carta, os duelos esperando resposta, como começar uma luta, o cartel, o deck com cartas de outros devs, o Codex, a evolução e o código do README, numa página só.

## Requirements

### Requirement: Acesso
O painel SHALL ficar em `/me`. Sem cookie de sessão, o servidor MUST redirecionar para `/auth/github?next=%2Fme` quando houver login configurado; sem login configurado, a página MUST explicar que o login não está disponível, sem laço de redirecionamento. Os endereços antigos `/me/battles`, `/me/codex`, `/me/evolution` e `/me/readme` MUST redirecionar com 308 para `/me#lutas`, `/me#codex`, `/me#evolucao` e `/me#readme`.

#### Scenario: Visitante sem sessão
- **WHEN** alguém sem sessão abre `/me`
- **THEN** recebe 307 para `/auth/github?next=%2Fme`

### Requirement: Carta
O painel SHALL mostrar a própria carta na mesa, com o mesmo campo de caracteres e a mesma entrada da página da carta, e um botão que a vira. Se a carta não carregar, o painel MUST mostrar o motivo no lugar da carta e manter duelos, cartel e deck.

### Requirement: Esperando resposta
Duelos por escrito pendentes em que o usuário é o desafiado SHALL aparecer no topo, até quatro, com quem desafiou, o tempo que falta e um link para responder. Havendo mais, um link MUST levar a `/battle`.

### Requirement: Jogar
O painel SHALL ter "Criar mesa" (`POST /api/v1/matches` com `mode: "desafio"`) e o formulário de treino contra qualquer login (`mode: "treino"`), com os rivais recentes como atalho.

### Requirement: Cartel
O painel SHALL mostrar vitórias, derrotas e empates somando duelos e lutas ao vivo, e as cinco últimas lutas e duelos concluídos, do mais recente ao mais antigo. Luta ao vivo terminada há menos de 55 minutos MUST ter link para a mesa; duelo MUST ter link para a página do duelo.

### Requirement: Deck
Quem entrou SHALL poder guardar a carta de outro dev pelo botão "Guardar no deck" na página da carta. O deck MUST guardar login, OVR e tipo do momento em que foi salvo, ordenar do mais recente ao mais antigo, ignorar maiúsculas no login, recusar a própria carta e parar em 30 cartas; guardar de novo uma carta que já está lá MUST atualizá-la sem duplicar. No painel, cada carta do deck SHALL levar à página do dev e ter "Treinar" e "Tirar".

#### Scenario: Deck cheio
- **WHEN** o deck tem 30 cartas e o usuário tenta guardar outra
- **THEN** a carta não entra e o botão explica o limite

### Requirement: Codex, evolução e README
O painel SHALL mostrar o Codex completo (espécies com nível e repositórios, quantas do catálogo foram achadas e quais faltam), o estágio com o XP que falta para o próximo e o XP por ano, e o código Markdown da carta para o README com botão de copiar e link para `/readme` com as outras opções. Ano sem histórico MUST aparecer como sem dados, nunca como zero.

### Requirement: Cache
Deck, duelos e cartel SHALL ser lidos pelo cache remoto do Next com as tags `deck:<login>` e `duels:<login>`, invalidadas por `updateTag` nas ações que os alteram.

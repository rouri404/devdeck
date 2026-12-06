# auth Specification

## Purpose
Permitir que um dev entre com a conta do GitHub para provar qual carta é a sua, duelar em nome dela e guardar o próprio cartel, sem pedir acesso a nenhum dado que não seja público.

## Requirements

### Requirement: Login com GitHub
O sistema SHALL autenticar pelo fluxo OAuth de um OAuth App do GitHub com escopo vazio. O pedido MUST levar um `state` aleatório guardado em cookie httpOnly de 10 minutos, e o retorno MUST ser recusado quando o `state` recebido não for igual ao guardado.

#### Scenario: Login concluído
- **WHEN** o dev autoriza o app no GitHub e volta para `/auth/callback` com o `state` correto
- **THEN** o sistema busca `/user` com o token recebido, cria a sessão e leva o dev para a página de onde saiu

#### Scenario: State adulterado
- **WHEN** o retorno chega com um `state` diferente do cookie
- **THEN** nenhuma sessão é criada e a página de origem mostra que o login falhou

### Requirement: Sessão assinada
A sessão SHALL ser um cookie `dd_session` httpOnly, `SameSite=Lax`, válido por 30 dias, com login, id, nome e avatar assinados por HMAC-SHA256 com `AUTH_SECRET` de pelo menos 32 caracteres. O token do GitHub MUST NOT ser guardado.

#### Scenario: Cookie adulterado
- **WHEN** alguém altera o conteúdo ou a assinatura do cookie
- **THEN** o sistema trata o visitante como não logado

#### Scenario: Sessão vencida
- **WHEN** passam mais de 30 dias desde o login
- **THEN** o sistema trata o visitante como não logado

### Requirement: Destino depois do login
O parâmetro `next` SHALL aceitar só caminhos internos que comecem com uma barra. Endereços externos, `//host` e barras invertidas MUST cair em `/battle`.

#### Scenario: Redirecionamento aberto
- **WHEN** o login começa com `next=//site-externo.com`
- **THEN** o dev volta para `/battle`

### Requirement: Sair
O sistema SHALL encerrar a sessão por `POST /auth/logout`, apagando o cookie.

#### Scenario: Sair pelo menu
- **WHEN** o dev escolhe "Sair" no menu da conta
- **THEN** o cookie é apagado e o dev volta para a home sem sessão

### Requirement: Login de desenvolvimento
Fora de produção e só com `DEV_LOGIN=1`, o sistema SHALL oferecer `/auth/dev` para entrar como qualquer login sem OAuth App. Em produção a rota MUST responder 404.

#### Scenario: Produção
- **WHEN** `NODE_ENV=production`, mesmo com `DEV_LOGIN=1`
- **THEN** `/auth/dev` responde 404

### Requirement: Login indisponível
Sem `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` e `AUTH_SECRET`, o sistema SHALL esconder o botão "Entrar" da barra e explicar na página de batalhas que o login não está configurado.

#### Scenario: Servidor sem OAuth App
- **WHEN** as variáveis do OAuth App não existem e `DEV_LOGIN` está desligado
- **THEN** a barra não mostra "Entrar" e `/battle` explica o que falta configurar

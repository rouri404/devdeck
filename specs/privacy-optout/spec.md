# privacy-optout Specification

## Purpose
Respeitar a privacidade de quem tem o perfil transformado em card: opt-out verificado pelo próprio dono da conta, minimização e retenção curta de dados, e salvaguardas contra uso abusivo do produto.

## Requirements

### Requirement: Opt-out verificado
O sistema SHALL permitir que a pessoa remova o próprio card após entrar com GitHub (OAuth sem escopos extras), via `POST /api/v1/me/optout`. O opt-out MUST ser registrado pelo `githubId`, para valer mesmo após troca de login.

#### Scenario: Opt-out confirmado
- **WHEN** a pessoa autenticada como `octocat` confirma o opt-out em `/privacidade`
- **THEN** o `githubId` de `octocat` é registrado como opt-out sem expiração

#### Scenario: Troca de login após opt-out
- **WHEN** a pessoa com opt-out troca o login para `octocat2`
- **THEN** o card de `octocat2` também exibe o estado de opt-out

### Requirement: Efeitos do opt-out
Em até 5 minutos após o opt-out, o card, a imagem, o JSON e as batalhas do login MUST exibir o estado de opt-out. O sistema SHALL apagar os snapshots do login no Redis e invalidar a tag de CDN `card:{login}`.

#### Scenario: Card após opt-out
- **WHEN** `/card/octocat.png` é solicitado 5 minutos após o opt-out
- **THEN** a imagem é o card "Este dev preferiu ficar fora da coleção", sem avatar nem nome
- **AND** `GET /api/v1/users/octocat` responde `403` com código `OPTED_OUT`

### Requirement: Desfazer o opt-out
O sistema SHALL permitir desfazer o opt-out pela mesma conta autenticada, via `DELETE /api/v1/me/optout`.

#### Scenario: Retorno à coleção
- **WHEN** a pessoa autenticada desfaz o opt-out
- **THEN** a próxima solicitação do card busca dados novos e exibe o card normalmente

### Requirement: Sem registro de consultas
O sistema MUST NOT registrar quem consultou o card de quem, nem exibir listas públicas de consultas recentes. Logs com IP SHALL ser retidos por no máximo 7 dias.

#### Scenario: Inspeção dos logs
- **WHEN** os logs estruturados de uma consulta de card são inspecionados
- **THEN** eles não associam o IP de origem ao login consultado além do período de retenção

### Requirement: Retenção limitada
Na v1, os dados do GitHub MUST ficar armazenados apenas durante o TTL do cache (até 7 dias para o snapshot volátil e até 30 dias para o histórico).

#### Scenario: Perfil não consultado
- **WHEN** um login não é consultado por 31 dias
- **THEN** nenhum dado desse login permanece armazenado

### Requirement: Política de privacidade
A página `/privacidade` SHALL explicar quais dados são usados, por quanto tempo ficam guardados, a base no tratamento de dados públicos (LGPD/GDPR) e como fazer ou desfazer o opt-out.

#### Scenario: Leitura da política
- **WHEN** o usuário abre `/privacidade`
- **THEN** a página lista os campos usados, os prazos de retenção e o botão "Entrar com GitHub para remover meu card"

### Requirement: Uso responsável
O site MUST exibir que o card não serve para avaliação profissional e MUST NOT oferecer busca, filtro ou ranking de pessoas que não aderiram explicitamente.

#### Scenario: Aviso no card
- **WHEN** a página de qualquer card é exibida
- **THEN** o rodapé contém o aviso de que o card mede atividade pública no GitHub, não a competência de alguém

### Requirement: Identidade original
A interface e as imagens MUST NOT usar termos, marcas ou arte de terceiros, como "Pokémon", "Pokédex", o logo do GitHub ou a Octocat. O GitHub SHALL ser citado apenas como fonte dos dados.

#### Scenario: Revisão de textos e assets
- **WHEN** os textos e assets do build são verificados por uma lista de termos proibidos
- **THEN** nenhuma ocorrência é encontrada

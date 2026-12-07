# dev-card Specification

## Purpose
Transformar o snapshot público de um dev em uma carta colecionável com seis stats, nota geral (OVR), tipo elemental, raridade, estágio de evolução e principais linguagens, exibida numa página própria e disponível em JSON.

## Requirements

### Requirement: Funções de normalização
O sistema SHALL normalizar métricas para inteiros de 0 a 99 com `normLog(x, ref) = min(99, round(99 × ln(1 + x) / ln(1 + ref)))` e `normLin(x, ref) = min(99, round(99 × x / ref))`, arredondando metades para cima.

#### Scenario: Valor acima da referência
- **WHEN** `normLin(300, 250)` é calculado
- **THEN** o resultado é 99

#### Scenario: Valor zero
- **WHEN** `normLog(0, 10000)` é calculado
- **THEN** o resultado é 0

### Requirement: Seis stats
O sistema SHALL calcular PODER = `normLog(S, 10000)`, CONSTÂNCIA = `normLin(AD365, 250)`, VELOCIDADE = `normLog(C365, 2000)`, SINERGIA = `normLog(PR365 + REV365 + 0,5 × ISS365, 500)`, VERSATILIDADE = `normLin(L, 12)` e CARISMA = `normLog(F, 10000)`.

#### Scenario: Perfil de referência
- **WHEN** os stats são calculados com S=120, AD365=140, C365=620, PR365=45, REV365=30, ISS365=12, L=6 e F=85
- **THEN** PODER é 52, CONSTÂNCIA é 55, VELOCIDADE é 84, SINERGIA é 70, VERSATILIDADE é 50 e CARISMA é 48

### Requirement: Nota geral (OVR)
O sistema SHALL calcular `OVR = round(0,25·PODER + 0,20·CONSTÂNCIA + 0,20·VELOCIDADE + 0,15·SINERGIA + 0,10·VERSATILIDADE + 0,10·CARISMA)` e exibi-la em destaque no card.

#### Scenario: OVR do perfil de referência
- **WHEN** os stats são 52, 55, 84, 70, 50 e 48
- **THEN** o OVR é 61

### Requirement: Tipo elemental
O sistema SHALL atribuir ao dev o tipo da espécie de maior nível no Codex, com desempate por bytes: Metal, Corporativo, Mobile, Web, Script, Dados ou Lambda, conforme o catálogo `codex-catalog.json`. Sem espécie, ou com espécie fora da tabela de tipos, o tipo MUST ser Neutro.

#### Scenario: Dev com Rust dominante
- **WHEN** a espécie de maior nível do dev é Rust
- **THEN** o tipo do card é Metal

#### Scenario: Dev sem linguagens
- **WHEN** o dev não tem nenhuma espécie no Codex
- **THEN** o tipo do card é Neutro

### Requirement: Conteúdo do card
O card SHALL exibir avatar, nome, login, tipo, OVR, os seis stats com barras, raridade, estágio de evolução com progresso de XP, até 3 espécies de maior nível, número de série (4 dígitos hexadecimais de `hash(githubId)`) e `RULES_VERSION`. Na Fase 2, SHALL exibir também até 3 conquistas.

#### Scenario: Card completo
- **WHEN** o card de um usuário ativo é gerado
- **THEN** todos os elementos listados aparecem no card
- **AND** o número de série é o mesmo mesmo após o usuário trocar de login

### Requirement: Arte do card
A arte do card SHALL ser a base isométrica do dev, gerada de forma determinística a partir do login, tipo, estágio, raridade, constância e Codex: cada espécie do Codex vira um prédio na cor da linguagem, com altura pelo nível. O estágio MUST definir o tamanho do terreno e quantos prédios cabem (bit 0, byte 1, kilobyte 2, megabyte 3, gigabyte 4, terabyte 5). O prédio principal MUST ter um telhado próprio do tipo, a lendária MUST ganhar uma bandeira dourada e gigabyte em diante MUST ganhar brilhos. A arte MUST NOT usar criaturas, mascotes ou arte de terceiros.

#### Scenario: Dev em estágio bit
- **WHEN** o card de um dev em estágio bit é gerado
- **THEN** a arte mostra um terreno em obra, sem prédios

#### Scenario: Linguagem de nível alto
- **WHEN** um dev tem Rust no nível 5 e Go no nível 2
- **THEN** o prédio de Rust é mais alto que o de Go e usa a cor de Rust

### Requirement: Estados especiais do card
O sistema SHALL exibir cards próprios para perfil vazio ("Card em branco", estágio Bit, stats zerados), organização, opt-out (sem avatar nem nome), modo somente cache ("na fila") e dados parciais (card normal com selo "dados parciais"), sem exibir erro técnico.

#### Scenario: Perfil vazio
- **WHEN** o card de um perfil sem repositórios nem contribuições é gerado
- **THEN** o card exibe "Card em branco" com a mensagem "Toda lenda começa com um `git init`"

### Requirement: Página do card
A rota `/u/{login}` SHALL exibir o card na mesa da home, sobre o campo de caracteres: a carta chega virada com o login na placa e vira quando os dados chegam. Enquanto espera, a página MUST mostrar o que está sendo lido no GitHub (perfil, repositórios, contribuições e anos anteriores). Ao lado do card, uma ficha SHALL listar raridade, tipo, estágio, OVR, os seis stats e as espécies do Codex, cada linha com o valor e de onde ele vem, e cada linha MUST abrir a explicação no lugar, com link para a fórmula em `/about`. As ações são Virar a carta, Guardar no deck (com login), Desafiar e Pôr no README. A página MUST incluir metadados Open Graph com a imagem do card.

#### Scenario: Revelação
- **WHEN** o usuário abre `/u/octocat`
- **THEN** a carta aparece virada com "@octocat" na placa e vira para mostrar a frente
- **AND** a ficha mostra os seis stats com o valor bruto de cada um

#### Scenario: Espera
- **WHEN** o card de um login ainda não está em cache
- **THEN** a página lista perfil, repositórios, contribuições e anos anteriores com o estado de cada leitura e os números lidos

#### Scenario: Explicação de um stat
- **WHEN** o usuário clica ou aperta Enter na linha de PODER
- **THEN** a linha se abre com a regra de PODER e o link para a fórmula, e a ficha já mostra o valor bruto de `S`

#### Scenario: Erro
- **WHEN** o login é uma organização, não existe, é inválido ou o GitHub não responde
- **THEN** a carta virada é descartada, a página diz o motivo e oferece o campo para outro login

### Requirement: API JSON do card
O sistema SHALL expor `GET /api/v1/users/{login}` retornando o `CardModel` (stats, OVR, tipo, raridade, evolução, Codex, conquistas, flags, valores brutos e `rulesVersion`). Erros MUST seguir o formato `{ "error": { "code", "message" } }`.

#### Scenario: Card em JSON
- **WHEN** `GET /api/v1/users/octocat` é chamado para um usuário válido
- **THEN** a resposta é `200` com `rulesVersion` e os seis stats entre 0 e 99

### Requirement: Determinismo
Para o mesmo snapshot, a mesma `RULES_VERSION` e os mesmos parâmetros, o sistema MUST produzir o mesmo `CardModel` e os mesmos bytes de imagem.

#### Scenario: Renderização repetida
- **WHEN** o mesmo card é renderizado duas vezes em PNG
- **THEN** os bytes das duas imagens são idênticos

### Requirement: Transparência das fórmulas
O sistema SHALL publicar a página `/about` com todas as fórmulas, limiares e a `RULES_VERSION` vigente, e o aviso de que o card mede atividade pública no GitHub, não o valor de uma pessoa.

#### Scenario: Consulta das fórmulas
- **WHEN** o usuário abre `/about`
- **THEN** a página lista as fórmulas de stats, OVR, raridade, níveis, XP e batalha com a versão vigente

### Requirement: Acessibilidade
As páginas MUST atender WCAG 2.1 AA, todos os dados do card MUST estar disponíveis em texto HTML, e animações MUST respeitar `prefers-reduced-motion`.

#### Scenario: Auditoria automática
- **WHEN** a página `/u/{login}` é auditada com axe-core
- **THEN** não há violações sérias nem críticas

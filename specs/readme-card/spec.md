# readme-card Specification

## Purpose
Disponibilizar o card como imagem SVG ou PNG estável e cacheável para READMEs do GitHub, com gerador de snippet e um modelo de GitHub Action que mantém a imagem atualizada automaticamente.

## Requirements

### Requirement: Endpoint SVG
O sistema SHALL servir `GET /card/{login}.svg` com `Content-Type: image/svg+xml`, tamanho 400×560, sem nenhuma referência externa (avatar e fontes embutidos) e com `Content-Security-Policy: default-src 'none'; img-src data:; style-src 'unsafe-inline'`.

#### Scenario: SVG autocontido
- **WHEN** `/card/octocat.svg` é solicitado
- **THEN** o SVG não contém URLs `http(s)` em `href` ou `src`
- **AND** todo texto vindo do GitHub está escapado

### Requirement: Endpoint PNG
O sistema SHALL servir `GET /card/{login}.png` com `Content-Type: image/png`, em 800×1120 quando `scale=2` (padrão) e 400×560 quando `scale=1`.

#### Scenario: PNG em escala 1
- **WHEN** `/card/octocat.png?scale=1` é solicitado
- **THEN** a imagem tem 400×560 pixels

### Requirement: Parâmetros de imagem
Os endpoints SHALL aceitar `theme` (`dark` por padrão, ou `light`), `lang` (`pt` por padrão, ou `en`) e, na Fase 2, `layout` (`card` ou `compact`). Qualquer outro parâmetro ou valor MUST resultar em `400`.

#### Scenario: Card em inglês e tema claro
- **WHEN** `/card/octocat.svg?theme=light&lang=en` é solicitado
- **THEN** os rótulos do card estão em inglês sobre fundo claro

### Requirement: Fonte única de renderização
O SVG e o PNG SHALL ser gerados a partir do mesmo componente JSX (Satori para SVG, resvg para PNG), sem navegador headless. Escritas não latinas e emoji MUST ter fontes de fallback embutidas.

#### Scenario: Nome em japonês
- **WHEN** o nome do usuário contém caracteres japoneses
- **THEN** o nome aparece renderizado sem caracteres substitutos (tofu)

### Requirement: Erros como imagem
Em erro, os endpoints de imagem SHALL responder `200` com um card de erro (usuário inexistente, organização, opt-out, na fila), cabeçalho `X-DevDeck-Error` com o código e `Cache-Control: public, max-age=300`, para nunca quebrar a imagem no README.

#### Scenario: Usuário inexistente no README
- **WHEN** `/card/nao-existe-xyz.png` é solicitado
- **THEN** a resposta é `200` com imagem de card de erro
- **AND** o cabeçalho `X-DevDeck-Error` é `USER_NOT_FOUND`

### Requirement: Imagem estável
A imagem do card MUST NOT conter data, hora ou qualquer valor que mude sem mudança nos dados, para que a mesma entrada produza os mesmos bytes.

#### Scenario: Duas renderizações em dias diferentes
- **WHEN** o card é renderizado em dois dias diferentes a partir do mesmo snapshot
- **THEN** os bytes das imagens são idênticos

### Requirement: Gerador de embed
A página `/readme` SHALL mostrar um preview ao vivo, seletores de tema, idioma e modo (direto ou via Action), e gerar um snippet Markdown com texto alternativo contendo login, raridade, tipo e OVR.

#### Scenario: Snippet gerado
- **WHEN** o usuário escolhe o modo direto para `octocat`
- **THEN** o snippet é `![Card DevDeck de @octocat — <raridade>, tipo <tipo>, OVR <ovr>](<url do svg>)` com os valores atuais

### Requirement: Modelo de GitHub Action
A página `/readme` SHALL oferecer um workflow YAML copiável que roda diariamente (cron fora do minuto 0) e manualmente, baixa o PNG com `curl --retry` para `.github/devdeck/card.png` e faz commit apenas quando a imagem muda, com permissão `contents: write`.

#### Scenario: Execução sem mudanças
- **WHEN** o workflow roda duas vezes seguidas sem mudança nos dados do usuário
- **THEN** a primeira execução cria um commit
- **AND** a segunda execução não cria commit

#### Scenario: Aviso de agendamento desativado
- **WHEN** o usuário escolhe o modo via Action
- **THEN** a página avisa que o GitHub desativa agendamentos em repositórios públicos sem atividade por 60 dias

### Requirement: Renderização no GitHub
O card servido pelos endpoints MUST ser exibido corretamente em READMEs do GitHub através do proxy de imagens (camo), nos temas claro e escuro.

#### Scenario: Teste manual em repositório de teste
- **WHEN** o snippet é colado no README de um repositório de teste
- **THEN** o card aparece renderizado na página do repositório

### Requirement: Layout compacto
(Fase 2) O sistema SHALL oferecer `layout=compact`, um banner horizontal com avatar, tipo, raridade, OVR e as 3 espécies principais.

#### Scenario: Banner compacto
- **WHEN** `/card/octocat.svg?layout=compact` é solicitado
- **THEN** a imagem tem orientação horizontal e contém avatar, tipo, raridade, OVR e espécies

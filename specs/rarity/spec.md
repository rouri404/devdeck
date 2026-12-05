# rarity Specification

## Purpose
Classificar cada card como Comum, Rara ou Lendária a partir das estrelas acumuladas e da atividade recente, com travas que evitam distorções e um acabamento visual distinto para cada raridade.

## Requirements

### Requirement: Score de raridade
O sistema SHALL calcular `score = 0,6 × normLog(S, 5000) + 0,4 × normLog(A90, 400)`, sem arredondar o resultado final.

#### Scenario: Score com componentes arredondados
- **WHEN** S=120 e A90=180
- **THEN** o score é 68,0 (0,6 × 56 + 0,4 × 86)

### Requirement: Faixas de raridade
O sistema SHALL classificar o card como Comum quando o score for menor que 60, Rara quando estiver entre 60 (inclusive) e 85 (exclusive), e Lendária quando for 85 ou mais, antes das travas.

#### Scenario: Card comum
- **WHEN** S=5 e A90=30
- **THEN** o score é 35,4 e a raridade é Comum

#### Scenario: Card lendário
- **WHEN** S=3000 e A90=100
- **THEN** o score é 86,2 e a raridade é Lendária

### Requirement: Travas de raridade
Após as faixas, o sistema SHALL aplicar em ordem: `S ≥ 1000` garante no mínimo Rara; Lendária MUST exigir `S ≥ 1000` e `A90 ≥ 30`, senão o máximo é Rara; `A90 = 0` limita a raridade a Rara.

#### Scenario: Projeto famoso e inativo
- **WHEN** S=10000 e A90=0
- **THEN** o score é 59,4
- **AND** a raridade é Rara

#### Scenario: Score alto sem estrelas suficientes
- **WHEN** o score é 85 ou mais e S é menor que 1000
- **THEN** a raridade é Rara

#### Scenario: Limiar de estrelas com pouca atividade
- **WHEN** S=1000 e A90=30
- **THEN** o score é 70,8 e a raridade é Rara

### Requirement: Acabamento visual por raridade
O sistema SHALL renderizar Comum com acabamento fosco e símbolo ●, Rara com brilho prateado e símbolo ★, e Lendária com efeito holográfico e símbolo ★★★, de forma consistente no SVG, no PNG e na página web.

#### Scenario: Comparação de golden images
- **WHEN** o mesmo snapshot é renderizado forçando cada uma das três raridades
- **THEN** as três imagens diferem das golden images correspondentes em no máximo a tolerância configurada
- **AND** diferem entre si no acabamento e no símbolo

### Requirement: Limiares versionados e calibráveis
Os pesos, as referências e os limiares de raridade MUST fazer parte de `RULES_VERSION`. A calibração da Fase 0 SHALL mirar a distribuição de 80% Comum, 17% Rara e 3% Lendária numa amostra de cerca de 1.000 perfis ativos.

#### Scenario: Validação da calibração
- **WHEN** as regras calibradas são aplicadas à amostra de calibração
- **THEN** cada faixa fica a no máximo 5 pontos percentuais da distribuição-alvo

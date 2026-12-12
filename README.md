<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="design/brand/devdeck-logo.svg">
    <img src="design/brand/devdeck-logo-ink.svg" alt="devdeck" height="56">
  </picture>
</p>

<p align="center"><b>Seu GitHub em carta.</b><br>
Stats, raridade e tipo calculados do seu perfil público, e lutas de cartas ao vivo contra outros devs.</p>

<p align="center"><a href="https://devdeck.cotoo.dev">devdeck.cotoo.dev</a></p>

<p align="center"><img src="docs/media/devdeck-tour.gif" alt="A home, o login digitado na carta e a carta real de @torvalds" width="800"></p>

## Rodar localmente

Precisa de Docker e de um token do GitHub sem nenhuma permissão.

```bash
cp .env.example .env          # preencha GITHUB_TOKEN
docker compose up -d          # http://localhost:3000
```

Testes: `pnpm test`, `pnpm e2e`, `pnpm typecheck` e `pnpm lint`.

Next.js, React e TypeScript, com Postgres, Redis e Ably. Arquitetura e deploy em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), requisitos em [`specs/`](specs/README.md) e as fórmulas das cartas em [`/about`](https://devdeck.cotoo.dev/about).

## Licença

Código sob a licença [MIT](LICENSE). A fonte Pilcrow Rounded não faz parte do repositório: é baixada da [Fontshare](https://www.fontshare.com/fonts/pilcrow-rounded) no primeiro `dev`, `build` ou `test`, sob a licença dela. JetBrains Mono e Silkscreen usam a [OFL](public/assets/fonts/OFL.txt).

<p align="center"><sub>Feito por <a href="https://github.com/rouri404">Gabriel Couto</a>, sem afiliação com o GitHub.</sub></p>

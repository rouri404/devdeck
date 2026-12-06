export interface SnippetInput {
  login: string;
  origin: string;
  mode: "direct" | "action";
  theme: "dark" | "light";
  lang: "pt" | "en";
  card: { rarity: string; type: string; ovr: number } | null;
}

const RAR_EN: Record<string, string> = { comum: "common", rara: "rare", lendaria: "legendary" };
const RAR_PT: Record<string, string> = { comum: "comum", rara: "rara", lendaria: "lendária" };
const TYPE_EN: Record<string, string> = { corporativo: "corporate", dados: "data", neutro: "neutral" };

function altText({ login, lang, card }: SnippetInput): string {
  if (lang === "en") return card ? `devdeck card for @${login}: ${RAR_EN[card.rarity]}, ${TYPE_EN[card.type] ?? card.type} type, OVR ${card.ovr}` : `devdeck card for @${login}`;
  return card ? `Carta devdeck de @${login}: ${RAR_PT[card.rarity]}, tipo ${card.type}, OVR ${card.ovr}` : `Carta devdeck de @${login}`;
}

export function readmeSnippet(input: SnippetInput): { markdown: string; workflow: string | null } {
  const q = [input.theme === "light" && "theme=light", input.lang === "en" && "lang=en"].filter(Boolean).join("&");
  const qs = q ? `?${q}` : "";
  const alt = altText(input);
  const page = `${input.origin}/u/${input.login}`;
  if (input.mode === "direct") {
    return { markdown: `[![${alt}](${input.origin}/card/${input.login}.svg${qs})](${page})`, workflow: null };
  }
  const workflow = `# .github/workflows/devdeck.yml, no repositório ${input.login}/${input.login}
name: Atualizar a carta devdeck
on:
  schedule:
    - cron: "17 6 * * *"
  workflow_dispatch:
permissions:
  contents: write
jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Baixar a carta
        run: |
          mkdir -p .github/devdeck
          curl -fsSL --retry 3 --retry-delay 15 "${input.origin}/card/${input.login}.png${qs}" \\
            -o .github/devdeck/card.png
      - name: Commit se mudou
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add .github/devdeck/card.png
          git diff --cached --quiet || git commit -m "chore: atualiza a carta devdeck"
          git push
`;
  return { markdown: `[![${alt}](./.github/devdeck/card.png)](${page})`, workflow };
}

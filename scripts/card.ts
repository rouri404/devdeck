// pnpm card <login> [--json]: busca o perfil no GitHub e imprime o card.
import { createGithubClient, type RateLimitInfo } from "@/lib/github/client";
import { GithubError, type GithubErrorCode } from "@/lib/github/errors";
import { formatCard } from "@/lib/format-card";
import { buildCard } from "@/lib/rules/card";

const MESSAGES: Record<GithubErrorCode, string> = {
  INVALID_LOGIN: "Esse não parece um usuário do GitHub: use letras, números e hífens simples, até 39 caracteres",
  USER_NOT_FOUND: "Não existe usuário com esse login no GitHub",
  ORG_NOT_SUPPORTED: "Esse login é de uma organização, e organizações ainda não têm carta",
  BAD_TOKEN: "O GitHub recusou o GITHUB_TOKEN. Gere um novo e tente de novo",
  RATE_LIMITED: "O limite de consultas do GitHub acabou",
  UPSTREAM: "O GitHub não respondeu direito. Tente de novo em alguns minutos",
};

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const login = args.find((a) => !a.startsWith("--"));
  if (!login) {
    console.error("Uso: pnpm card <login> [--json]");
    return 1;
  }
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.error("Defina GITHUB_TOKEN. Para testar localmente: GITHUB_TOKEN=$(gh auth token) pnpm card <login>");
    return 1;
  }

  const costs: RateLimitInfo[] = [];
  const client = createGithubClient({ token, onRateLimit: (r) => costs.push(r) });
  const now = new Date();
  try {
    const snapshot = await client.fetchSnapshot(login, now);
    const history = await client.fetchHistory(snapshot.login, snapshot.contributionYears, now);
    const card = buildCard(snapshot, history, now);
    console.log(json ? JSON.stringify(card, null, 2) : formatCard(card));
    if (!json) {
      const last = costs.at(-1);
      console.error(`\n${costs.length} consultas, custo ${costs.map((c) => c.cost).join(" + ")}${last ? `, saldo ${last.remaining}` : ""}`);
    }
    return 0;
  } catch (e) {
    if (e instanceof GithubError) {
      const reset = e.resetAt ? ` Volta às ${new Date(e.resetAt).toLocaleTimeString("pt-BR")}` : "";
      console.error(MESSAGES[e.code] + reset);
      return 1;
    }
    throw e;
  }
}

main().then(
  (code) => process.exit(code),
  (e: unknown) => {
    console.error(`Erro inesperado: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  },
);

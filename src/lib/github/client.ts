import type { GithubSnapshot, HistorySnapshot } from "@/lib/types";
import { GithubError } from "./errors";
import { isValidLogin, normalizeLogin } from "./login";
import { type GqlRepoPage, joinPeriods, toHistory, toSnapshot, userOf } from "./normalize";
import { buildHistoryQuery, Q1_CARD_VOLATILE, Q1_PERIOD, Q1_PROFILE, Q1B_REPOS_PAGE } from "./queries";

const ENDPOINT = "https://api.github.com/graphql";
const MAX_RETRIES = 2;
const MAX_PAGES = 3;
const MAX_RETRY_WAIT_MS = 60_000;
const DAY = 86_400_000;
// O GitHub corta consultas por volta de 10 s; erro rápido é falha passageira, erro demorado é consulta pesada.
const SLOW_MS = 8000;
const QUARTER = 91;

class TooSlow extends Error {}

function periods(from: Date, to: Date, yearFrom: Date) {
  const midnight = (t: number) => t - (t % DAY);
  const cuts = [1, 2, 3].map((i) => midnight(from.getTime() + i * QUARTER * DAY));
  const marks = [...new Set([from.getTime(), ...cuts, yearFrom.getTime(), to.getTime()])].filter((t) => t >= from.getTime()).sort((a, b) => a - b);
  return marks.slice(1).map((end, i) => ({ from: new Date(marks[i]), to: new Date(end === to.getTime() ? end : end - 1000) }));
}

export interface GithubClientOptions {
  token: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  onRateLimit?: (r: RateLimitInfo) => void;
  now?: () => number;
}

export interface RateLimitInfo {
  cost: number;
  remaining: number;
  resetAt: string;
}

export interface GithubClient {
  fetchSnapshot(login: string, now: Date): Promise<GithubSnapshot>;
  fetchHistory(login: string, contributionYears: number[], now: Date): Promise<HistorySnapshot>;
}

const HISTORY_CHUNK = 3;
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createGithubClient(opts: GithubClientOptions): GithubClient {
  const doFetch = opts.fetch ?? globalThis.fetch;
  const sleep = opts.sleep ?? defaultSleep;
  const clock = opts.now ?? Date.now;

  async function post(query: string, variables: Record<string, unknown>, splitIfSlow = false): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      const retry = async (why: string, waitMs?: number) => {
        if (attempt >= MAX_RETRIES) throw new GithubError("UPSTREAM", `${why} depois de ${attempt + 1} tentativas`);
        await sleep(waitMs ?? 2 ** attempt * 500 + Math.floor(Math.random() * 250));
      };

      let res: Response;
      const started = clock();
      const tooSlow = () => splitIfSlow && clock() - started >= SLOW_MS;
      try {
        res = await doFetch(ENDPOINT, {
          method: "POST",
          headers: { authorization: `bearer ${opts.token}`, "content-type": "application/json", "user-agent": "devdeck" },
          body: JSON.stringify({ query, variables }),
        });
      } catch {
        if (tooSlow()) throw new TooSlow();
        await retry("Falha de rede ao falar com o GitHub");
        continue;
      }
      if (res.status === 401) throw new GithubError("BAD_TOKEN", "O GitHub recusou o token do servidor");

      const reset = Number(res.headers.get("x-ratelimit-reset"));
      const retryAfter = Number(res.headers.get("retry-after"));
      const resetAt =
        reset > 0 ? new Date(reset * 1000).toISOString() : retryAfter > 0 ? new Date(Date.now() + retryAfter * 1000).toISOString() : undefined;

      if (res.status === 403 || res.status === 429) {
        // Limite esgotado ou espera longa demais: não adianta repetir agora.
        if (res.headers.get("x-ratelimit-remaining") === "0" || retryAfter * 1000 > MAX_RETRY_WAIT_MS) {
          throw new GithubError("RATE_LIMITED", "Limite de consultas do GitHub esgotado", resetAt);
        }
        await retry(`O GitHub respondeu ${res.status}`, retryAfter > 0 ? retryAfter * 1000 : undefined);
        continue;
      }
      if (res.status >= 500) {
        if (tooSlow()) throw new TooSlow();
        await retry(`O GitHub respondeu ${res.status}`);
        continue;
      }
      if (!res.ok) throw new GithubError("UPSTREAM", `O GitHub respondeu ${res.status}`);

      let body: { data?: unknown; errors?: Array<{ type?: string }> };
      try {
        body = (await res.json()) as typeof body;
      } catch {
        throw new GithubError("UPSTREAM", "O GitHub respondeu algo que não é JSON");
      }
      if (body.errors?.some((e) => e.type === "RATE_LIMITED")) throw new GithubError("RATE_LIMITED", "Limite de consultas do GitHub esgotado", resetAt);
      if (body.errors && tooSlow()) throw new TooSlow();
      if (!body.data) throw new GithubError("UPSTREAM", "O GitHub respondeu sem dados");
      const rl = (body.data as { rateLimit?: RateLimitInfo }).rateLimit;
      if (rl) opts.onRateLimit?.({ cost: rl.cost, remaining: rl.remaining, resetAt: rl.resetAt });
      return body;
    }
  }

  function checkedLogin(raw: string): string {
    const login = normalizeLogin(raw);
    if (!isValidLogin(login)) throw new GithubError("INVALID_LOGIN", "Esse não parece um usuário do GitHub");
    return login;
  }

  async function snapshotInParts(login: string, from: Date, to: Date, yearFrom: Date): Promise<unknown> {
    const spans = periods(from, to, yearFrom);
    const [profile, ...parts] = await Promise.all([
      post(Q1_PROFILE, { login }),
      ...spans.map((s) => post(Q1_PERIOD, { login, from: s.from.toISOString(), to: s.to.toISOString() })),
    ]);
    return joinPeriods(profile, parts, spans.map((s) => s.from >= yearFrom));
  }

  return {
    async fetchSnapshot(raw, now) {
      const login = checkedLogin(raw);
      const from = new Date(now.getTime() - 365 * DAY);
      const yearFrom = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      const q1 = await post(Q1_CARD_VOLATILE, { login, from: from.toISOString(), to: now.toISOString(), yearFrom: yearFrom.toISOString() }, true).catch((e) => {
        if (e instanceof TooSlow) return snapshotInParts(login, from, now, yearFrom);
        throw e;
      });
      let page = userOf(q1).repositories;
      const extra: GqlRepoPage[] = [];
      while (page.pageInfo.hasNextPage && page.pageInfo.endCursor && 1 + extra.length < MAX_PAGES) {
        const res = (await post(Q1B_REPOS_PAGE, { login, after: page.pageInfo.endCursor })) as { data: { user: { repositories: GqlRepoPage } | null } };
        if (!res.data.user) throw new GithubError("USER_NOT_FOUND", "Usuário não encontrado no GitHub");
        page = res.data.user.repositories;
        extra.push(page);
      }
      return toSnapshot(q1, extra, now);
    },

    async fetchHistory(raw, contributionYears, now) {
      const login = checkedLogin(raw);
      const past = contributionYears.filter((y) => y < now.getUTCFullYear()).sort((a, b) => a - b);
      if (past.length === 0) return { fetchedAt: now.toISOString(), years: {} };
      const chunks: number[][] = [];
      for (let i = 0; i < past.length; i += HISTORY_CHUNK) chunks.push(past.slice(i, i + HISTORY_CHUNK));
      const parts = await Promise.all(chunks.map(async (ys) => toHistory(await post(buildHistoryQuery(ys), { login }), now)));
      return { fetchedAt: now.toISOString(), years: Object.assign({}, ...parts.map((p) => p.years)) };
    },
  };
}

import { describe, expect, test, vi } from "vitest";
import { createGithubClient } from "@/lib/github/client";
import type { GithubError } from "@/lib/github/errors";
import { NOW, exemploDevHistory, exemploDevSnapshot } from "../fixtures/snapshots/exemplo-dev";
import q1 from "../fixtures/github/exemplo-dev.q1.json";
import q2 from "../fixtures/github/exemplo-dev.q2.json";
import org from "../fixtures/github/org.q1.json";
import page1 from "../fixtures/github/many-repos.page1.json";
import page2 from "../fixtures/github/many-repos.page2.json";
import page3 from "../fixtures/github/many-repos.page3.json";

const TOKEN = "ghp_teste123";
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

function fakeFetch(...responses: Response[]) {
  const queue = [...responses];
  return vi.fn<typeof fetch>(async () => {
    const r = queue.shift();
    if (!r) throw new Error("fetch chamado mais vezes que o esperado");
    return r;
  });
}
const noSleep = vi.fn<(ms: number) => Promise<void>>(async () => {});

describe("fetchSnapshot", () => {
  test("busca, autentica e normaliza", async () => {
    const fetch = fakeFetch(json(q1));
    const s = await createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchSnapshot("Exemplo-Dev", NOW);
    expect(s).toEqual(exemploDevSnapshot);
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe("https://api.github.com/graphql");
    expect(new Headers(init?.headers).get("authorization")).toBe(`bearer ${TOKEN}`);
    const body = JSON.parse(String(init?.body));
    expect(body.variables).toEqual({ login: "exemplo-dev", from: "2025-12-05T12:00:00.000Z", to: "2026-12-05T12:00:00.000Z", yearFrom: "2026-01-01T00:00:00.000Z" });
  });

  test("login inválido falha sem chamar a rede", async () => {
    const fetch = fakeFetch();
    await expect(createGithubClient({ token: TOKEN, fetch }).fetchSnapshot("exemplo--dev", NOW)).rejects.toMatchObject({ code: "INVALID_LOGIN" });
    expect(fetch).not.toHaveBeenCalled();
  });

  test("organização vira ORG_NOT_SUPPORTED", async () => {
    await expect(createGithubClient({ token: TOKEN, fetch: fakeFetch(json(org)) }).fetchSnapshot("uma-org", NOW)).rejects.toMatchObject({ code: "ORG_NOT_SUPPORTED" });
  });

  test("pagina até 3 páginas e marca dados parciais", async () => {
    const fetch = fakeFetch(json(page1), json(page2), json(page3));
    const s = await createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchSnapshot("muitos-repos", NOW);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(s.repos).toHaveLength(300);
    expect(s.partialData).toBe(true);
    expect(JSON.parse(String(fetch.mock.calls[1][1]?.body)).variables).toEqual({ login: "muitos-repos", after: "c100" });
  });

  test("HTTP 401 vira BAD_TOKEN sem vazar o token", async () => {
    const err = (await createGithubClient({ token: TOKEN, fetch: fakeFetch(json({ message: "Bad credentials" }, 401)) })
      .fetchSnapshot("exemplo-dev", NOW).then(() => null, (e: unknown) => e)) as GithubError;
    expect(err.code).toBe("BAD_TOKEN");
    expect(err.message).not.toContain(TOKEN);
    expect(JSON.stringify(err)).not.toContain(TOKEN);
  });

  test("repete erro transitório até 2 vezes", async () => {
    const fetch = fakeFetch(json({}, 502), json({}, 502), json(q1));
    const sleep = vi.fn<(ms: number) => Promise<void>>(async () => {});
    await createGithubClient({ token: TOKEN, fetch, sleep }).fetchSnapshot("exemplo-dev", NOW);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  test("desiste depois de 3 tentativas com UPSTREAM", async () => {
    const fetch = fakeFetch(json({}, 502), json({}, 503), json({}, 504));
    await expect(createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchSnapshot("exemplo-dev", NOW)).rejects.toMatchObject({ code: "UPSTREAM" });
  });

  test("respeita Retry-After do limite secundário", async () => {
    const fetch = fakeFetch(json({ message: "You have exceeded a secondary rate limit" }, 403, { "retry-after": "7" }), json(q1));
    const sleep = vi.fn<(ms: number) => Promise<void>>(async () => {});
    await createGithubClient({ token: TOKEN, fetch, sleep }).fetchSnapshot("exemplo-dev", NOW);
    expect(sleep).toHaveBeenCalledWith(7000);
  });

  test("limite primário esgotado vira RATE_LIMITED com resetAt", async () => {
    const body = { errors: [{ type: "RATE_LIMITED", message: "API rate limit exceeded for user ID 1." }] };
    const fetch = fakeFetch(json(body, 200, { "x-ratelimit-reset": "1796479200" }));
    await expect(createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchSnapshot("exemplo-dev", NOW))
      .rejects.toMatchObject({ code: "RATE_LIMITED", resetAt: new Date(1796479200 * 1000).toISOString() });
  });
});

describe("perfil pesado demais para uma consulta só", () => {
  type Sent = { query: string; variables: { from?: string; to?: string } };
  const totals = { totalCommitContributions: 10, totalPullRequestContributions: 1, totalPullRequestReviewContributions: 0, totalIssueContributions: 0, totalRepositoryContributions: 0 };

  function heavy(first: () => Response) {
    let clock = 0;
    const sent: Sent[] = [];
    const fetch = vi.fn<typeof globalThis.fetch>(async (_u, init) => {
      const body = JSON.parse(String(init?.body)) as Sent;
      sent.push(body);
      if (body.query.startsWith("query CardVolatile")) {
        clock += 11_000;
        return first();
      }
      if (body.query.startsWith("query CardProfile")) {
        const { lastYear, ...user } = q1.data.user;
        return json({ data: { owner: q1.data.owner, user: { ...user, years: { contributionYears: lastYear.contributionYears } } } });
      }
      const day = body.variables.from!.slice(0, 10);
      return json({ data: { user: { part: { ...totals, contributionCalendar: { weeks: [{ contributionDays: [{ date: day, contributionCount: 2 }] }] } } } } });
    });
    return { sent, client: createGithubClient({ token: TOKEN, fetch, sleep: noSleep, now: () => clock }) };
  }

  test.each([
    ["502", () => json({}, 502)],
    ["erro sem dados", () => json({ errors: [{ message: "Something went wrong while executing your query" }] })],
  ])("%s demorado divide o período e soma as partes", async (_n, first) => {
    const { sent, client } = heavy(first);
    const s = await client.fetchSnapshot("exemplo-dev", NOW);
    const parts = sent.filter((x) => x.query.startsWith("query CardPeriod")).map((x) => x.variables).sort((a, b) => a.from!.localeCompare(b.from!));
    expect(sent.filter((x) => x.query.startsWith("query CardVolatile"))).toHaveLength(1);
    expect(parts[0].from).toBe("2025-12-05T12:00:00.000Z");
    expect(parts.at(-1)!.to).toBe("2026-12-05T12:00:00.000Z");
    expect(parts.map((x) => x.from)).toContain("2026-01-01T00:00:00.000Z");
    expect(s.lastYear.commits).toBe(10 * parts.length);
    expect(s.currentYear.commits).toBe(10 * parts.filter((x) => x.from! >= "2026-01-01").length);
    expect(s.lastYear.calendar).toEqual(parts.map((x) => ({ date: x.from!.slice(0, 10), count: 2 })));
    expect(s.repos).toEqual(exemploDevSnapshot.repos);
    expect(s.contributionYears).toEqual(exemploDevSnapshot.contributionYears);
  });
});

describe("fetchHistory", () => {
  test("consulta só os anos passados", async () => {
    const fetch = fakeFetch(json(q2));
    const h = await createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchHistory("exemplo-dev", [2026, 2025, 2024], NOW);
    expect(h).toEqual(exemploDevHistory);
    const query = JSON.parse(String(fetch.mock.calls[0][1]?.body)).query as string;
    expect(query).toContain("y2024:");
    expect(query).toContain("y2025:");
    expect(query).not.toContain("y2026:");
  });

  test("muitos anos viram consultas paralelas de até 3 anos, juntadas no fim", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async (_u, init) => {
      const query = JSON.parse(String(init?.body)).query as string;
      const years = [...query.matchAll(/y(\d{4}):/g)].map((m) => m[1]);
      const user = Object.fromEntries(years.map((y) => [`y${y}`, { totalCommitContributions: Number(y) - 2000, totalPullRequestContributions: 0, totalPullRequestReviewContributions: 0, totalIssueContributions: 0, totalRepositoryContributions: 0 }]));
      return json({ data: { user } });
    });
    const h = await createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchHistory("exemplo-dev", [2026, 2018, 2019, 2020, 2021, 2022, 2023, 2024], NOW);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(Object.keys(h.years).map(Number).sort()).toEqual([2018, 2019, 2020, 2021, 2022, 2023, 2024]);
    expect(h.years[2021].commits).toBe(21);
  });

  test("sem anos passados não chama a rede", async () => {
    const fetch = fakeFetch();
    expect(await createGithubClient({ token: TOKEN, fetch }).fetchHistory("conta-nova", [2026], NOW)).toEqual({ fetchedAt: NOW.toISOString(), years: {} });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("onRateLimit", () => {
  test("informa o custo e o saldo de cada consulta", async () => {
    const seen: Array<{ cost: number; remaining: number }> = [];
    await createGithubClient({ token: TOKEN, fetch: fakeFetch(json(q1)), onRateLimit: (r) => seen.push(r) }).fetchSnapshot("exemplo-dev", NOW);
    expect(seen).toEqual([{ cost: 1, remaining: 4990, resetAt: "2026-12-05T13:00:00Z" }]);
  });
});

describe("falhas de rede e respostas estranhas", () => {
  test("fetch que rejeita é repetido e termina em UPSTREAM", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => { throw new TypeError("fetch failed"); });
    await expect(createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchSnapshot("exemplo-dev", NOW)).rejects.toMatchObject({ code: "UPSTREAM" });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  test("fetch que rejeita uma vez e depois responde funciona", async () => {
    let first = true;
    const fetch = vi.fn<typeof globalThis.fetch>(async () => { if (first) { first = false; throw new TypeError("fetch failed"); } return json(q1); });
    expect(await createGithubClient({ token: TOKEN, fetch, sleep: noSleep }).fetchSnapshot("exemplo-dev", NOW)).toEqual(exemploDevSnapshot);
  });
  test("HTTP 200 com HTML vira UPSTREAM", async () => {
    const html = new Response("<html>oops</html>", { status: 200, headers: { "content-type": "text/html" } });
    await expect(createGithubClient({ token: TOKEN, fetch: fakeFetch(html), sleep: noSleep }).fetchSnapshot("exemplo-dev", NOW)).rejects.toMatchObject({ code: "UPSTREAM" });
  });
});

describe("limite primário por HTTP", () => {
  test("403 com remaining 0 vira RATE_LIMITED sem repetir, mesmo com Retry-After", async () => {
    const fetch = fakeFetch(json({ message: "API rate limit exceeded" }, 403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1796479200", "retry-after": "60" }));
    const sleep = vi.fn<(ms: number) => Promise<void>>(async () => {});
    await expect(createGithubClient({ token: TOKEN, fetch, sleep }).fetchSnapshot("exemplo-dev", NOW))
      .rejects.toMatchObject({ code: "RATE_LIMITED", resetAt: new Date(1796479200 * 1000).toISOString() });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
  test("Retry-After longo demais não bloqueia: vira RATE_LIMITED", async () => {
    const fetch = fakeFetch(json({ message: "secondary rate limit" }, 403, { "retry-after": "3600" }));
    const sleep = vi.fn<(ms: number) => Promise<void>>(async () => {});
    await expect(createGithubClient({ token: TOKEN, fetch, sleep }).fetchSnapshot("exemplo-dev", NOW)).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(sleep).not.toHaveBeenCalled();
  });
});

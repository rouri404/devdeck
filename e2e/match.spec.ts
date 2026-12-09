import { expect, test, type Browser, type Page } from "@playwright/test";
import { noHorizontalScroll, record } from "./helpers";

const HOST = "mojombo";
const GUEST = "defunkt";
const BOT = "octocat";

test.describe.configure({ mode: "serial" });

async function as(browser: Browser, login: string | null, opts: { width?: number; height?: number; reducedMotion?: "reduce" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.width ?? 1440, height: opts.height ?? 900 }, reducedMotion: opts.reducedMotion });
  const page = await ctx.newPage();
  if (login) {
    await page.goto(`/auth/dev?login=${login}&next=/battle`);
    await expect(page.locator(".nav-user summary")).toBeVisible();
  }
  return { ctx, page };
}

const hand = (p: Page) => p.locator(".lt-hand .lc-hand");
const handIds = (p: Page) => hand(p).evaluateAll((els) => els.map((e) => e.getAttribute("data-id")));
const ready = (p: Page) => p.locator(".lt-hand.can .lc-hand");
const ended = (p: Page) => p.locator('.lt[data-status="fim"]');

async function playOut(pages: Page[], ms = 170_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const done = await Promise.all(pages.map((p) => ended(p).count()));
    if (done.every(Boolean)) return;
    for (const p of pages) {
      const c = ready(p).first();
      if (await c.isVisible().catch(() => false)) await c.click({ timeout: 1500 }).catch(() => {});
    }
    await pages[0].waitForTimeout(300);
  }
  throw new Error("a luta não terminou");
}

test("desafio ao vivo, um lado pelo Ably e outro consultando: mesa, aceite, contagem, jogadas escondidas, recarga e fim igual nos dois", async ({ browser }) => {
  test.setTimeout(300_000);
  const A = await as(browser, HOST);
  const B = await as(browser, GUEST);
  await B.ctx.route("https://realtime.ably.io/**", (r) => r.abort());
  const before = { a: await record(A.page), b: await record(B.page) };

  await A.page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(A.page).toHaveURL(/\/match\/[\w-]+$/);
  const url = new URL(A.page.url()).pathname;
  const id = url.split("/").pop()!;
  await expect(A.page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  await expect(A.page.getByLabel("Link da mesa")).toHaveValue(new RegExp(`${url}$`));

  const anon = await browser.newPage();
  await anon.goto(url);
  await expect(anon.getByRole("heading", { name: "Entre para lutar" })).toBeVisible();
  await expect(anon.getByRole("link", { name: "Entrar com GitHub" })).toHaveAttribute("href", `/auth/github?next=${encodeURIComponent(url)}`);
  await anon.close();

  await B.page.goto(url);
  await B.page.getByRole("button", { name: "Aceitar luta" }).click();
  for (const p of [A.page, B.page]) await p.getByRole("button", { name: "Pronto", exact: true }).click();
  for (const p of [A.page, B.page]) {
    await expect(p.locator(".lt-count")).toBeVisible({ timeout: 5000 });
    await expect(hand(p)).toHaveCount(5);
  }

  await expect(ready(B.page).first()).toBeVisible({ timeout: 10_000 });
  await ready(B.page).first().click();
  await expect(A.page.locator(".lt-slot-them .lc-back")).toBeVisible();
  const bView = await (await B.ctx.request.get(`/api/v1/matches/${id}`)).json();
  const aView = await (await A.ctx.request.get(`/api/v1/matches/${id}`)).json();
  const played = JSON.stringify(bView.youPlayed);
  expect(bView.youPlayed).toBeTruthy();
  expect(aView.theyPlayed).toBe(true);
  expect(aView.youPlayed).toBeNull();
  expect(aView.rounds).toHaveLength(0);
  const { hand: own, ...rest } = aView;
  expect(JSON.stringify(rest), "a carta de B não pode chegar a A antes da revelação").not.toContain(played);
  expect(JSON.stringify(rest)).not.toContain(`"youPlayed":{`);
  if (!own.some((c: object) => JSON.stringify(c) === played)) expect(JSON.stringify(aView)).not.toContain(played);
  await ready(A.page).first().click();
  await expect(A.page.locator(".lt-say [aria-live]")).not.toBeEmpty();

  await expect(ready(A.page).first()).toBeVisible({ timeout: 10_000 });
  const ids = await handIds(A.page);
  await A.page.reload();
  await expect(hand(A.page)).toHaveCount(ids.length);
  expect(await handIds(A.page)).toEqual(ids);

  await playOut([A.page, B.page]);
  const end = async (p: Page) => [await p.locator(".lt-end-t").innerText(), await p.locator(".lt-end-how").innerText()];
  const [ea, eb] = [await end(A.page), await end(B.page)];
  expect(ea).toEqual(eb);
  expect(ea[0]).toMatch(new RegExp(`^(@${HOST} vence|@${GUEST} vence|Empate)$`));
  await expect(A.page.getByRole("button", { name: "Revanche" })).toBeVisible();
  await expect(A.page.getByRole("link", { name: "Voltar às batalhas" })).toBeVisible();

  const after = { a: await record(A.page), b: await record(B.page) };
  const delta = (x: typeof after.a, y: typeof after.a) => ({ v: x.v - y.v, d: x.d - y.d, e: x.e - y.e });
  const da = delta(after.a, before.a), db = delta(after.b, before.b);
  expect(da.v + da.d + da.e).toBe(1);
  expect(db.v + db.d + db.e).toBe(1);
  expect(da.v).toBe(db.d);
  if (ea[0] === `@${HOST} vence`) expect(da.v).toBe(1);
  await expect(A.page.locator(".dl", { hasText: "Últimas lutas" }).locator(`a[href="${url}"]`)).toBeVisible();

  for (const x of [A, B]) await x.ctx.close();
});

test("a contagem só começa quando os dois apertam pronto", async ({ browser }) => {
  test.setTimeout(90_000);
  const A = await as(browser, HOST);
  const B = await as(browser, GUEST);
  await A.page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(A.page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  await B.page.goto(new URL(A.page.url()).pathname);
  await B.page.getByRole("button", { name: "Aceitar luta" }).click();

  const pronto = (p: Page) => p.getByRole("button", { name: "Pronto", exact: true });
  for (const p of [A.page, B.page]) {
    await expect(pronto(p)).toBeVisible();
    await expect(hand(p)).toHaveCount(5);
  }
  await pronto(A.page).click();
  await expect(A.page.locator(".lt-readyring")).toContainText(`esperando @${GUEST}`);
  await expect(B.page.locator(".lt-readyring")).toContainText(`@${HOST} está pronto`);
  await B.page.waitForTimeout(2500);
  for (const p of [A.page, B.page]) await expect(p.locator(".lt-count")).toHaveCount(0);

  await pronto(B.page).click();
  for (const p of [A.page, B.page]) await expect(p.locator(".lt-count")).toBeVisible({ timeout: 8000 });
  await A.ctx.close();
  await B.ctx.close();
});

test("entrar com código leva à mesa, e código errado avisa @phone", async ({ browser }) => {
  test.setTimeout(90_000);
  const A = await as(browser, HOST);
  const B = await as(browser, GUEST, test.info().project.name === "phone" ? { width: 390, height: 844 } : {});
  await A.page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(A.page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  const code = (await A.page.locator(".lt-code .ct").innerText()).replace(/\s/g, "");
  expect(code).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);

  await B.page.goto("/battle");
  const field = B.page.getByLabel("Entrar com código");
  await field.fill("abc");
  await field.press("Enter");
  await expect(B.page.locator("#join-help")).toHaveText("O código tem 6 letras e números");
  await field.click();
  await expect(field).toBeFocused();
  await field.fill("ZZZ-ZZZ");
  await expect(B.page.locator("#join-help")).toHaveText("Código não encontrado");
  await expect(B.page).toHaveURL(/\/battle$/);

  await expect(field).toHaveValue("ZZZZZZ");
  const clear = B.page.getByRole("button", { name: "Limpar" });
  const msg = (await B.page.locator("#join-help").boundingBox())!;
  const btn = (await clear.boundingBox())!;
  expect(Math.abs(btn.y + btn.height / 2 - (msg.y + msg.height / 2))).toBeLessThan(6);
  expect(btn.x - (msg.x + msg.width)).toBeLessThan(24);
  expect(await B.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await B.page.screenshot({ path: `/tmp/claude-1000/s/093968577692/scratchpad/join/limpar-${test.info().project.name}.png` });
  await clear.click();
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
  await expect(B.page.locator("#join-help")).toHaveText("");
  await field.pressSequentially(`${code.slice(0, 3).toLowerCase()} ${code.slice(3)}`);
  await expect(B.page).toHaveURL(new URL(A.page.url()).pathname);
  await expect(B.page.getByRole("button", { name: "Aceitar luta" })).toBeVisible();

  await A.ctx.close();
  await B.ctx.close();
});

test("a mesa fecha quando quem criou sai", async ({ browser }) => {
  test.setTimeout(90_000);
  const A = await as(browser, HOST);
  await A.page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(A.page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  const url = new URL(A.page.url()).pathname;
  await A.page.close();
  await A.ctx.close();
  const B = await as(browser, GUEST);
  await B.page.waitForTimeout(16_000);
  await B.page.goto(url);
  await expect(B.page.getByRole("heading", { name: "Mesa fechada", level: 2 })).toBeVisible();
  await expect(B.page.getByRole("button", { name: "Aceitar luta" })).toHaveCount(0);
  await B.ctx.close();
});

test("treino contra um dev começa sem segundo jogador, aceita teclado e termina", async ({ browser }) => {
  test.setTimeout(240_000);
  const A = await as(browser, GUEST);
  const before = await record(A.page);
  await A.page.locator("#train-login").fill(BOT);
  await A.page.getByRole("button", { name: `Treinar contra @${BOT}` }).click();
  await expect(A.page).toHaveURL(/\/match\/[\w-]+$/);
  await expect(A.page.locator(".lt-count")).toBeVisible();
  await expect(hand(A.page)).toHaveCount(5);

  await expect(ready(A.page).first()).toBeVisible({ timeout: 10_000 });
  const second = (await handIds(A.page))[1];
  await ready(A.page).first().focus();
  await A.page.keyboard.press("ArrowRight");
  await expect(hand(A.page).nth(1)).toBeFocused();
  await A.page.keyboard.press("Enter");
  await expect(A.page.locator(".lt-say [aria-live]")).not.toBeEmpty();
  expect(await handIds(A.page)).not.toContain(second);

  await playOut([A.page]);
  await expect(A.page.locator(".lt-end-t")).toHaveText(new RegExp(`^(@${GUEST} vence|@${BOT} vence|Empate)$`));
  expect(await record(A.page), "treino não conta no cartel").toEqual(before);
  await A.ctx.close();
});

test("no celular, 390 px sem rolagem lateral e com movimento reduzido", async ({ browser }) => {
  test.setTimeout(120_000);
  const A = await as(browser, GUEST, { width: 390, height: 844, reducedMotion: "reduce" });
  await A.page.goto("/battle");
  await noHorizontalScroll(A.page);
  await A.page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(A.page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  await noHorizontalScroll(A.page);

  const r = await A.ctx.request.post("/api/v1/matches", { data: { mode: "treino", opponent: BOT } });
  const { id } = await r.json();
  await A.page.goto(`/match/${id}`);
  await expect(hand(A.page)).toHaveCount(5);
  await noHorizontalScroll(A.page);
  await ready(A.page).first().click({ timeout: 10_000 });
  await expect(A.page.locator(".lt-say [aria-live]")).not.toBeEmpty();
  await noHorizontalScroll(A.page);
  await A.ctx.close();
});

import { expect, test } from "@playwright/test";
import { asUser, newDuel, noHorizontalScroll, record, U } from "./helpers";

test.describe.configure({ mode: "serial" });

test("desafio completo: pendente, terceiros, resposta, replay e cartel", async ({ browser }) => {
  const A = await asUser(browser, U.a);
  const B = await asUser(browser, U.b);
  const C = await asUser(browser, U.c);
  const before = { a: await record(A.page), b: await record(B.page) };

  await newDuel(A.page, U.b, ["carisma", "poder", "versatilidade"]);
  await expect(A.page).toHaveURL(/\/duel\/[\w-]+$/);
  const url = new URL(A.page.url()).pathname;
  await expect(A.page.getByRole("heading", { name: `Esperando @${U.b}` })).toBeVisible();
  await expect(A.page.locator(".played.closed .pc")).toHaveCount(3);

  const html = await (await A.ctx.request.get(url)).text();
  expect(html, "a mão de quem desafiou não pode ir para o navegador").not.toMatch(/versatilidade[^<]{0,80}rodada|"hand"/);

  await C.page.goto(url);
  await expect(C.page.getByRole("heading", { name: new RegExp(`Este duelo é entre @${U.a} e @${U.b}`) })).toBeVisible();
  await expect(C.page.locator(".duel-form")).toHaveCount(0);

  const anon = await browser.newPage();
  await anon.goto(url);
  await expect(anon.getByRole("heading", { name: `É você, @${U.b}?` })).toBeVisible();
  await expect(anon.locator(".duel-form")).toHaveCount(0);
  await anon.close();

  await B.page.goto("/battle");
  await expect(B.page.locator(".dl", { hasText: "Esperando você" }).locator(`a[href="${url}"]`)).toBeVisible();

  await B.page.goto(url);
  await B.page.getByRole("button", { name: "Usar os três maiores" }).click();
  await B.page.getByRole("button", { name: "Aceitar o duelo" }).click();
  await expect(B.page.locator(".duel-grid")).toBeVisible();
  await expect(B.page.getByRole("heading", { name: `@${U.a} contra @${U.b}` })).toBeVisible();

  await B.page.getByRole("button", { name: "Ver o resultado" }).click();
  await expect(B.page.locator(".pc.open")).toHaveCount(6);
  const score = await B.page.locator(".score").innerText();
  const [sa, sb] = score.split(" a ").map(Number);

  const after = { a: await record(A.page), b: await record(B.page) };
  const delta = (x: typeof after.a, y: typeof after.a) => ({ v: x.v - y.v, d: x.d - y.d, e: x.e - y.e });
  const da = delta(after.a, before.a), db = delta(after.b, before.b);
  expect(da.v + da.d + da.e, "cartel de quem desafiou").toBe(1);
  expect(db.v + db.d + db.e, "cartel do desafiado").toBe(1);
  expect(da.v).toBe(db.d);
  expect(da.d).toBe(db.v);
  if (sa > sb) expect(da.v).toBe(1);
  if (sb > sa) expect(db.v).toBe(1);

  await B.page.goto(url);
  await expect(B.page.locator(".duel-form")).toHaveCount(0);

  for (const x of [A, B, C]) await x.ctx.close();
});

test("treino resolve na hora e não mexe no cartel", async ({ browser }) => {
  const A = await asUser(browser, U.c);
  const before = await record(A.page);
  await newDuel(A.page, U.d, ["poder", "carisma", "sinergia"], "Treino");
  await expect(A.page).toHaveURL(/\/duel\//);
  await expect(A.page.getByText("Treino: o oponente jogou no automático")).toBeVisible();
  await expect(A.page.getByRole("link", { name: `Desafiar @${U.d} de verdade` })).toBeVisible();
  expect(await record(A.page)).toEqual(before);
  await A.ctx.close();
});

test("duas respostas ao mesmo tempo: só uma vale", async ({ browser }) => {
  const A = await asUser(browser, U.a);
  await newDuel(A.page, U.b, ["poder", "carisma", "sinergia"]);
  await expect(A.page).toHaveURL(/\/duel\//);
  const url = new URL(A.page.url()).pathname;
  const B1 = await asUser(browser, U.b);
  const B2 = await asUser(browser, U.b);
  for (const p of [B1.page, B2.page]) {
    await p.goto(url);
    await p.getByRole("button", { name: "Usar os três maiores" }).click();
  }
  await Promise.all([B1.page.getByRole("button", { name: "Aceitar o duelo" }).click(), B2.page.getByRole("button", { name: "Aceitar o duelo" }).click()]);
  await Promise.all([B1.page.waitForLoadState("networkidle"), B2.page.waitForLoadState("networkidle")]);
  const replays = (await B1.page.locator(".duel-grid").count()) + (await B2.page.locator(".duel-grid").count());
  const errors = (await B1.page.locator(".df-error").count()) + (await B2.page.locator(".df-error").count());
  expect(replays + errors).toBe(2);
  expect(replays).toBeGreaterThanOrEqual(1);
  const loser = (await B1.page.locator(".df-error").count()) ? B1.page : B2.page;
  if (errors) await expect(loser.locator(".df-error")).toHaveText(/já foi jogado|sendo resolvido/);
  for (const x of [A, B1, B2]) await x.ctx.close();
});

test("replay passo a passo", async ({ browser }) => {
  const A = await asUser(browser, U.c);
  await newDuel(A.page, U.a, ["poder", "carisma", "sinergia"], "Treino");
  const p = A.page;
  await expect(p.locator(".pc.open")).toHaveCount(0);
  await p.getByRole("button", { name: "Próxima rodada" }).click();
  await expect(p.locator(".pc.open")).toHaveCount(2);
  await expect(p.locator(".calc")).toBeVisible();
  await p.getByRole("button", { name: "Próxima rodada" }).click();
  await p.getByRole("button", { name: "Próxima rodada" }).click();
  await expect(p.locator(".pc.open")).toHaveCount(6);
  await expect(p.getByRole("button", { name: "Ver o resultado" })).toBeDisabled();
  await expect(p.locator(".dialog [aria-live]")).toContainText(/vence|Empate/);
  await p.getByRole("button", { name: "Assistir de novo" }).click();
  await expect(p.getByRole("button", { name: "Pausar" })).toBeVisible();
  await expect(p.locator(".pc.open")).toHaveCount(6, { timeout: 15_000 });
  await expect(p.getByRole("button", { name: "Assistir de novo" })).toBeVisible();
  await A.ctx.close();
});

test("duelo inexistente mostra a página do site com status 404 @phone", async ({ page }) => {
  const r = await page.goto("/duel/naoexiste123");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Essa carta não está no deck" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir para as batalhas" })).toBeVisible();
});

test("o desafiado vê o aviso na barra", async ({ browser }) => {
  const A = await asUser(browser, U.d);
  await newDuel(A.page, U.c, ["poder", "carisma", "sinergia"]);
  await expect(A.page).toHaveURL(/\/duel\//);
  const B = await asUser(browser, U.c);
  await expect(B.page.locator(".nav-badge")).toBeVisible();
  await B.page.locator(".nav-user summary").click();
  await expect(B.page.locator(".menu-count")).toContainText("esperando você");
  await expect(B.page.locator(".scout")).toHaveCount(0);
  await B.page.goto(new URL(A.page.url()).pathname);
  await expect(B.page.locator(".scout")).toContainText(`@${U.d}`);
  expect(await B.page.locator(".chip-stat.is-counter").count()).toBeGreaterThanOrEqual(3);
  for (const x of [A, B]) await x.ctx.close();
});

test("replay sem rolagem lateral no celular @phone", async ({ page }) => {
  await page.goto(`/auth/dev?login=${U.c}&next=/battle`);
  await newDuel(page, U.d, ["poder", "carisma", "sinergia"], "Treino");
  await expect(page).toHaveURL(/\/duel\//);
  await page.getByRole("button", { name: "Ver o resultado" }).click();
  await noHorizontalScroll(page);
});

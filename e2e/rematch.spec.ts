import { expect, test, type Browser, type Page } from "@playwright/test";

async function as(browser: Browser, login: string) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`/auth/dev?login=${login}&next=/battle`);
  await expect(page.locator(".nav-user summary")).toBeVisible();
  return { ctx, page };
}

const ended = (p: Page) => p.locator('.lt[data-status="fim"]');
const ready = (p: Page) => p.locator(".lt-hand.can .lc-hand");

test("revanche fica na mesma sala e recomeça sem placar velho", async ({ browser }) => {
  test.setTimeout(300_000);
  const A = await as(browser, "sstephenson");
  const B = await as(browser, "josh");
  await A.page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(A.page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  const url = new URL(A.page.url()).pathname;
  await B.page.goto(url);
  await B.page.getByRole("button", { name: "Aceitar luta" }).click();

  for (const round of [1, 2]) {
    for (const p of [A.page, B.page]) await p.getByRole("button", { name: "Pronto", exact: true }).click();
    const until = Date.now() + 200_000;
    while (Date.now() < until && !((await ended(A.page).count()) && (await ended(B.page).count()))) {
      for (const p of [A.page, B.page]) {
        const c = ready(p).first();
        if (await c.isVisible().catch(() => false)) await c.click({ timeout: 1500 }).catch(() => {});
      }
      await A.page.waitForTimeout(300);
    }
    await expect(ended(A.page)).toBeVisible();
    await expect(ended(B.page)).toBeVisible();
    if (round === 2) break;

    await A.page.getByRole("button", { name: "Revanche" }).click();
    await expect(A.page.getByRole("button", { name: /Esperando @/ })).toBeDisabled();
    await expect(B.page.getByRole("button", { name: /Aceitar revanche de @/ })).toBeVisible();
    await B.page.getByRole("button", { name: /Aceitar revanche/ }).click();
    for (const p of [A.page, B.page]) {
      await expect(p.getByRole("button", { name: "Pronto", exact: true })).toBeVisible();
      expect(new URL(p.url()).pathname).toBe(url);
      await expect(p.locator(".lt-hand .lc-hand")).toHaveCount(5);
      await expect(p.locator(".pile-cell.on")).toHaveCount(0);
      await expect(p.locator(".lt-series b:visible")).toHaveCount(2);
    }
  }
  const lines = await (await A.ctx.request.get(`/api/v1/matches/${url.split("/").pop()}`)).json();
  expect(lines.game).toBe(2);
  await A.page.goto("/battle");
  await A.page.locator(".dl .rival").first().click();
  await expect(A.page).toHaveURL(/\/u\/josh$/);
  await A.ctx.close();
  await B.ctx.close();
});

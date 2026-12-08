import { expect, test, type Browser } from "@playwright/test";
import { loginAs, U } from "./helpers";

async function homeToCard(browser: Browser, reducedMotion: "reduce" | "no-preference") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.locator("#home-login").fill(U.a);
  await page.locator("#home-login").press("Enter");
  await expect(page).toHaveURL(new RegExp(`/u/${U.a}$`));
  await expect(page.locator(".u-plate")).toHaveText(`@${U.a}`);
  await expect(page.locator(".u-face .card")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`@${U.a}`);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Gerar minha carta" })).toBeEnabled();
  await page.goForward();
  await expect(page.locator(".u-face .card")).toBeVisible();
  await ctx.close();
}

test("da home a carta chega à mesa", async ({ browser }) => {
  await homeToCard(browser, "no-preference");
});

test("da home a carta chega à mesa sem movimento", async ({ browser }) => {
  await homeToCard(browser, "reduce");
});

test("criar mesa leva à mesa já posta, com o seu lugar ocupado", async ({ page }) => {
  await loginAs(page, U.b);
  await page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(page).toHaveURL(/\/match\/[\w-]+$/);
  await expect(page.locator(".hub-skel")).toHaveCount(0);
  await expect(page.locator(".lt-lobby .seat-a .card-back")).toContainText(`@${U.b}`);
  await expect(page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Criar mesa" })).toBeEnabled();
});

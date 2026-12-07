import { expect, test } from "@playwright/test";
import { noHorizontalScroll } from "./helpers";

test("home cabe numa tela e leva à carta", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seu GitHub em carta");
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(900);
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(720);
  await page.getByRole("button", { name: "Gerar minha carta" }).click();
  await expect(page.locator("#home-help")).toHaveText("Informe um usuário");
  await page.locator("#home-login").fill("bad--login");
  await page.getByRole("button", { name: "Gerar minha carta" }).click();
  await expect(page.locator("#home-help")).toHaveText("Login inválido");
  await expect(page.locator(".gen-try")).toHaveCount(0);
  await page.locator("#home-login").fill("torvalds");
  await page.getByRole("button", { name: "Gerar minha carta" }).click();
  await expect(page).toHaveURL(/\/u\/torvalds$/);
});

test("home sem JavaScript envia o formulário", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.locator("#home-login").fill("@Gaearon");
  await page.locator("#home-login").press("Enter");
  await expect(page).toHaveURL(/\/u\/gaearon$/);
  await ctx.close();
});

test("home no celular sem rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#home-login")).toBeVisible();
  await noHorizontalScroll(page);
});

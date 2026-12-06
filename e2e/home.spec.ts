import { expect, test } from "@playwright/test";
import { noHorizontalScroll } from "./helpers";

test("home cabe numa tela e leva à carta", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seu GitHub em carta");
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(900);
  await page.locator("#login").fill("bad--login");
  await page.getByRole("button", { name: "Gerar minha carta" }).click();
  await expect(page.locator("#gen-help")).toHaveText("Login inválido");
  await page.locator(".gen-try a", { hasText: "torvalds" }).click();
  await expect(page).toHaveURL(/\/u\/torvalds$/);
});

test("home no celular sem rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#login")).toBeVisible();
  await noHorizontalScroll(page);
});

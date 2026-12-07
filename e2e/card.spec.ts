import { expect, test, type Locator } from "@playwright/test";
import { noHorizontalScroll, U } from "./helpers";

async function press(button: Locator, attr: string, value: string) {
  await expect(async () => {
    if ((await button.getAttribute(attr)) !== value) await button.click();
    await expect(button).toHaveAttribute(attr, value, { timeout: 1000 });
  }).toPass();
}

test("a carta chega virada com o login e vira para mostrar a ficha", async ({ page }) => {
  await page.goto(`/u/${U.a}`);
  await expect(page.locator(".u-plate")).toHaveText(`@${U.a}`);
  await expect(page.locator(".u-face .card")).toBeVisible();
  await expect(page.locator(".u-back")).toHaveCSS("visibility", "hidden");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`@${U.a}`);

  const carta = page.getByRole("region", { name: "Carta" });
  for (const k of ["raridade", "tipo", "estágio", "OVR"]) await expect(carta.getByRole("button", { name: new RegExp(`^${k}`) })).toBeVisible();
  const stats = page.getByRole("region", { name: /^Stats/ }).getByRole("button");
  await expect(stats).toHaveCount(6);
  await expect(stats.first()).toContainText(/poder\s*\d+.*estrela/);
  await expect(page.getByRole("region", { name: /^Codex/ })).toBeVisible();
});

test("cada linha da ficha abre a explicação no lugar, pelo mouse ou teclado", async ({ page }) => {
  await page.goto(`/u/${U.a}`);
  const poder = page.getByRole("button", { name: /^poder/ });
  await press(poder, "aria-expanded", "true");
  const more = page.locator(`[id="${await poder.getAttribute("aria-controls")}"]`);
  await expect(more).toContainText("10 mil valem 99");
  await expect(more.getByRole("link", { name: "Ver a fórmula" })).toHaveAttribute("href", "/about#d-stats");

  const raridade = page.getByRole("button", { name: /^raridade/ });
  await raridade.focus();
  await page.keyboard.press("Enter");
  await expect(raridade).toHaveAttribute("aria-expanded", "true");
  await expect(poder).toHaveAttribute("aria-expanded", "false");
  await expect(more).toBeHidden();
});

test("vira a carta, leva ao README e abre o desafio", async ({ page }) => {
  await page.goto(`/u/${U.a}`);
  await press(page.locator(".u-actions-row button[aria-pressed]"), "aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Ver a frente" })).toBeVisible();
  await expect(page.locator(".u-face .card")).toHaveClass(/flipped/);
  await expect(page.getByRole("link", { name: "Pôr no README" })).toHaveAttribute("href", `/readme?login=${U.a}`);

  await page.getByRole("button", { name: "Desafiar" }).click();
  await expect(page.locator("#rival")).toBeFocused();
  await page.locator("#rival").fill(U.b);
  await page.locator("#rival").press("Enter");
  await expect(page).toHaveURL(new RegExp(`/battle/${U.a}/${U.b}$`));
});

test("o login digitado na home chega virado na mesa", async ({ page }) => {
  await page.goto("/");
  await page.locator("#home-login").fill(U.c);
  await page.getByRole("button", { name: "Gerar minha carta" }).click();
  await expect(page).toHaveURL(new RegExp(`/u/${U.c}$`));
  await expect(page.locator(".u-plate")).toHaveText(`@${U.c}`);
  await expect(page.locator(".u-face .card")).toBeVisible();
});

test("organização descarta a carta e oferece outro login", async ({ page }) => {
  await page.goto("/u/github");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("@github é uma organização");
  await expect(page.getByText("Só pessoas têm carta", { exact: true })).toBeVisible();
  await expect(page.locator(".u-discard")).toHaveCount(1);
  await expect(page.locator(".u-face, .u-actions")).toHaveCount(0);
  await expect(page.locator("#login")).toBeVisible();
});

test("login que não existe e login inválido", async ({ page }) => {
  await page.goto("/u/zz-no-such-user-404x");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("@zz-no-such-user-404x não existe no GitHub");
  await expect(page.getByText("Confira o login", { exact: true })).toBeVisible();

  await page.goto("/u/bad--login");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Login inválido");
  await expect(page.locator(".u-plate, .u-face")).toHaveCount(0);
});

test("login com maiúsculas vai para o endereço canônico", async ({ page }) => {
  await page.goto("/u/OctoCat");
  await expect(page).toHaveURL(/\/u\/octocat$/);
  await expect(page.locator(".u-face .card")).toBeVisible();
});

test("no celular a carta vem antes da ficha, sem rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/u/${U.b}`);
  await expect(page.locator(".u-face .card")).toBeVisible();
  const card = await page.locator(".u-hold").boundingBox();
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(card!.y).toBeLessThan(title!.y);
  await press(page.getByRole("button", { name: "Desafiar" }), "aria-expanded", "true");
  await noHorizontalScroll(page);
});

test("com movimento reduzido a carta já está de frente", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await page.goto(`/u/${U.a}`);
  await expect(page.locator(".u-face .card")).toBeVisible();
  await expect(page.locator(".u-back")).toHaveCSS("visibility", "hidden");
  await expect(page.locator(".u-actions")).toHaveCSS("opacity", "1");
  await ctx.close();
});

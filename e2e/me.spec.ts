import { expect, test } from "@playwright/test";
import { loginAs, noHorizontalScroll, U } from "./helpers";

test("sem sessão, o painel manda para o login", async ({ request }) => {
  const r = await request.get("/me/codex", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(r.headers().location).toContain("/auth/github?next=%2Fme%2Fcodex");
});

test.describe("painel", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, U.b);
    await page.goto("/me");
    await expect(page.locator(".me-stats .stat")).toHaveCount(4);
    await expect(page.locator(".shell[data-hydrated]")).toHaveCount(1);
  });

  test("mostra a carta, os quatro números e navega pelas seções", async ({ page }) => {
    await expect(page.locator(".me-title:visible")).toContainText(`@${U.b}`);
    await expect(page.locator(".side-nav a[aria-current=page]")).toHaveText(/Carta/);
    for (const [name, title] of [
      ["Codex", "Codex"],
      ["Batalhas", "Batalhas"],
      ["Evolução", "Evolução"],
      ["README", "README"],
    ]) {
      await page.locator(".side-nav a", { hasText: name }).first().click();
      await expect(page.locator(".me-title:visible")).toContainText(title);
      await expect(page.locator(".crumb:visible")).toContainText(name);
    }
  });

  test("o seletor de ano troca o ano das contribuições", async ({ page }) => {
    const label = page.locator(".me-stats .stat").nth(1).locator(".stat-l");
    const now = Number((await page.locator(".date-btn").innerText()).trim());
    await page.locator(".date-btn").click();
    await page.locator(".pop-years a", { hasText: String(now - 1) }).click();
    await expect(page).toHaveURL(new RegExp(`year=${now - 1}`));
    await expect(label).toHaveText(`Contribuições em ${now - 1}`);
  });

  test("Frente e Verso viram a carta", async ({ page }) => {
    await page.getByRole("link", { name: "Verso" }).click();
    await expect(page).toHaveURL(/side=back/);
    await expect(page.locator(".me-stage .card-app")).toHaveClass(/flipped/);
  });

  test("Ctrl+K busca um dev", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await expect(page.locator("#dev-search")).toBeFocused();
    await page.keyboard.type(" @Octocat ");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/u\/octocat$/);
  });

  test("busca com login inválido avisa sem sair da página", async ({ page }) => {
    await page.locator("#dev-search").fill("nao valido!!");
    await page.keyboard.press("Enter");
    await expect(page.locator("#dev-search-err")).toHaveText("Login do GitHub inválido");
    await expect(page).toHaveURL(/\/me$/);
  });

  test("guardar no deck aparece na barra lateral e dá para tirar", async ({ page }) => {
    await page.goto(`/u/${U.c}`);
    const btn = page.locator(".deck-form button");
    if ((await btn.getAttribute("aria-pressed")) === "true") {
      await btn.click();
      await expect(btn).toHaveAttribute("aria-pressed", "false");
    }
    await btn.click();
    await expect(btn).toHaveText("No seu deck");
    await page.goto("/me");
    await expect(page.locator(".side-deck a", { hasText: U.c })).toBeVisible();

    await page.goto(`/u/${U.c}`);
    await page.locator(".deck-form button").click();
    await expect(page.locator(".deck-form button")).toHaveText("Guardar no deck");
    await page.goto("/me");
    await expect(page.locator(".side-deck a", { hasText: U.c })).toHaveCount(0);
  });

  test("a própria carta não tem botão de deck", async ({ page }) => {
    await page.goto(`/u/${U.b}`);
    await expect(page.locator(".u-actions")).toBeVisible();
    await expect(page.locator(".deck-form")).toHaveCount(0);
  });

  test("recolher a barra lateral fica guardado", async ({ page }) => {
    await page.locator(".side-toggle:visible").click();
    await expect(page.locator(".shell")).toHaveClass(/is-collapsed/);
    await page.reload();
    await expect(page.locator(".shell")).toHaveClass(/is-collapsed/);
    await page.locator(".side-toggle:visible").click();
    await expect(page.locator(".shell")).not.toHaveClass(/is-collapsed/);
  });
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("no celular o menu abre, navega e fecha @phone", async ({ page }) => {
    await loginAs(page, U.b);
    await page.goto("/me");
    await expect(page.locator(".me-stats .stat")).toHaveCount(4);
    await expect(page.locator(".shell[data-hydrated]")).toHaveCount(1);
    await noHorizontalScroll(page);
    await page.locator(".shell-menu").click();
    await expect(page.locator(".shell")).toHaveClass(/is-open/);
    await page.locator(".side-nav a", { hasText: "Codex" }).click();
    await expect(page.locator(".me-title:visible")).toContainText("Codex");
    await expect(page.locator(".shell")).not.toHaveClass(/is-open/);
    await noHorizontalScroll(page);
  });
});

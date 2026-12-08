import { expect, test } from "@playwright/test";
import { loginAs, noHorizontalScroll, seedDuel, U } from "./helpers";

test("sem sessão, o painel manda para o login", async ({ request }) => {
  const r = await request.get("/me", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(r.headers().location).toContain("/auth/github?next=%2Fme");
});

test("as antigas seções do painel levam ao painel", async ({ request }) => {
  for (const [from, to] of [
    ["/me/battles", "/me#lutas"],
    ["/me/codex", "/me#codex"],
    ["/me/evolution", "/me#evolucao"],
    ["/me/readme", "/me#readme"],
  ]) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status()).toBe(308);
    expect(r.headers().location).toBe(to);
  }
});

test.describe("painel", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, U.b, "/me");
    await page.goto("/me");
    await expect(page.locator(".me-top .u-face .card-app")).toBeVisible();
  });

  test("mostra a própria carta, que vira, e o resto do painel", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`@${U.b}`);
    const card = page.locator(".me-top .card-app");
    await page.getByRole("button", { name: "Virar a carta" }).click();
    await expect(card).toHaveClass(/flipped/);
    await page.getByRole("button", { name: "Ver a frente" }).click();
    await expect(card).not.toHaveClass(/flipped/);
    for (const h of ["Jogar", "Cartel", "Deck", "Codex", "Evolução", "README"]) {
      await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^${h}`) })).toBeVisible();
    }
    await expect(page.locator(".me-code")).toContainText(`/card/${U.b}.svg`);
  });

  test("Criar mesa abre uma luta ao vivo", async ({ page }) => {
    await page.locator("#jogar").getByRole("button", { name: "Criar mesa" }).click();
    await expect(page).toHaveURL(/\/match\/[\w-]+$/);
  });

  test("treino contra um login começa pelo painel", async ({ page }) => {
    await page.locator("#train-login").fill(" @Gaearon ");
    await page.locator("#jogar").getByRole("button", { name: `Treinar contra @${U.c}` }).click();
    await expect(page).toHaveURL(/\/match\/[\w-]+$/);
  });

  test("treino com login inválido avisa sem sair do painel", async ({ page }) => {
    await page.locator("#train-login").fill("nao valido!!");
    await page.locator("#train-login").press("Enter");
    await expect(page.locator("#train-help")).toHaveText("Login inválido");
    await expect(page).toHaveURL(/\/me$/);
  });

  test("carta guardada na página do dev aparece no deck e sai pelo painel", async ({ page }) => {
    await page.goto(`/u/${U.c}`);
    const btn = page.locator(".deck-form button");
    if ((await btn.getAttribute("aria-pressed")) !== "true") {
      await btn.click();
      await expect(btn).toHaveText("No seu deck");
    }
    await page.goto("/me");
    const tile = page.locator(".dk", { hasText: `@${U.c}` });
    await expect(tile).toBeVisible();
    await expect(tile.locator(".dk-card")).toHaveAttribute("href", `/u/${U.c}`);
    await tile.getByRole("button", { name: `Tirar @${U.c} do deck` }).click();
    await expect(tile).toHaveCount(0);
    await page.reload();
    await expect(page.locator(".me-top .u-face")).toBeVisible();
    await expect(page.locator(".dk", { hasText: `@${U.c}` })).toHaveCount(0);
    await page.goto(`/u/${U.c}`);
    await expect(page.locator(".deck-form button")).toHaveText("Guardar no deck");
  });

  test("a própria carta não tem botão de deck", async ({ page }) => {
    await page.goto(`/u/${U.b}`);
    await expect(page.locator(".u-actions")).toBeVisible();
    await expect(page.locator(".deck-form")).toHaveCount(0);
  });
});

test("duelo por escrito esperando resposta aparece no painel e leva ao duelo", async ({ browser }) => {
  const a = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pa = await a.newPage();
  await loginAs(pa, U.a);
  const url = await seedDuel(pa, U.b, ["poder", "carisma", "sinergia"]);
  await a.close();

  const b = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pb = await b.newPage();
  await loginAs(pb, U.b, "/me");
  await pb.goto("/me");
  const waiting = pb.locator("#esperando");
  await expect(waiting.getByRole("heading", { name: /Esperando resposta/ })).toBeVisible();
  await waiting.locator(`a[href="${url}"]`).click();
  await expect(pb).toHaveURL(new RegExp(`${url}$`));
  await b.close();
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("painel no celular sem rolagem lateral @phone", async ({ page }) => {
    await loginAs(page, U.b, "/me");
    await page.goto("/me");
    await expect(page.locator(".me-top .u-face .card-app")).toBeVisible();
    await noHorizontalScroll(page);
    await page.locator("#deck").scrollIntoViewIfNeeded();
    await page.locator(".me-miss summary").click();
    await noHorizontalScroll(page);
  });
});

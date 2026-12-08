import { expect, test } from "@playwright/test";
import { loginAs, noHorizontalScroll, pickHand, seedDuel, U } from "./helpers";

test.describe("sem login", () => {
  test("mostra o login e a simulação rápida @phone", async ({ page }) => {
    await page.goto("/battle");
    await expect(page.getByRole("link", { name: "Entrar com GitHub" })).toBeVisible();
    await expect(page.locator(".duel-form")).toHaveCount(0);
    await noHorizontalScroll(page);
  });

  test("simulação rápida leva para a batalha dos dois", async ({ page }) => {
    await page.goto("/battle");
    await page.getByLabel("Primeiro dev").fill(" Octocat ");
    await page.getByLabel("Segundo dev").fill("@torvalds");
    await page.getByRole("button", { name: "Simular" }).click();
    await expect(page).toHaveURL(/\/battle\/octocat\/torvalds$/);
  });

  test("simulação com login inválido avisa", async ({ page }) => {
    await page.goto("/battle");
    await page.getByLabel("Primeiro dev").fill("nao valido!!");
    await page.getByLabel("Segundo dev").fill("torvalds");
    await page.getByRole("button", { name: "Simular" }).click();
    await expect(page.getByText("Login inválido", { exact: true })).toBeVisible();
  });
});

test.describe("sessão", () => {
  test("entrar mostra o avatar, sair volta ao botão Entrar", async ({ page }) => {
    await loginAs(page, U.a);
    await page.locator(".nav-user summary").click();
    await expect(page.locator(".nav-user-who")).toHaveText(`@${U.a}`);
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".nav-login")).toBeVisible();
  });

  test("cookie adulterado vale como sem login", async ({ page, context }) => {
    await loginAs(page, U.a);
    const [c] = (await context.cookies()).filter((x) => x.name === "dd_session");
    const [body, sig] = c.value.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url").toString()), login: U.b })).toString("base64url");
    await context.addCookies([{ ...c, value: `${forged}.${sig}` }]);
    await page.goto("/battle");
    await expect(page.locator(".nav-login")).toBeVisible();
    await expect(page.locator(".hub-live")).toHaveCount(0);
  });

  test("next externo não redireciona para fora", async ({ request }) => {
    for (const next of ["//evil.example", "https://evil.example", "/\\evil.example"]) {
      const r = await request.get(`/auth/dev?login=${U.a}&next=${encodeURIComponent(next)}`, { maxRedirects: 0 });
      expect(r.status()).toBe(303);
      expect(new URL(r.headers().location).pathname).toBe("/battle");
      expect(new URL(r.headers().location).host).toBe(new URL(r.url()).host);
    }
  });

  test("logout só por POST", async ({ request }) => {
    const r = await request.get("/auth/logout", { maxRedirects: 0 });
    expect(r.status()).toBe(405);
  });
});

test.describe("responder um duelo pendente", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, U.a);
    const url = await seedDuel(page, U.b, ["poder", "carisma", "sinergia"]);
    await loginAs(page, U.b, url);
    await expect(page.locator(".hand-pool")).toBeVisible();
  });

  test("no máximo três stats, na ordem do clique, e dá para tirar", async ({ page }) => {
    await pickHand(page, ["carisma", "poder", "sinergia"]);
    const slots = page.locator(".hand-slots .slot strong");
    await expect(slots).toHaveText(["carisma", "poder", "sinergia"]);
    await expect(page.locator(".chip-stat:disabled")).toHaveCount(3);
    await page.getByRole("button", { name: "Tirar poder da rodada 2" }).click();
    await expect(slots).toHaveText(["carisma", "sinergia"]);
    await expect(page.locator(".chip-stat:disabled")).toHaveCount(0);
  });

  test("usar os três maiores preenche a mão", async ({ page }) => {
    await page.getByRole("button", { name: "Usar os três maiores" }).click();
    await expect(page.locator(".hand-slots .slot.on")).toHaveCount(3);
  });

  test("funciona pelo teclado", async ({ page }) => {
    const chip = page.locator(".chip-stat").first();
    await chip.focus();
    await page.keyboard.press("Enter");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Space");
    await expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  test("mão incompleta não responde", async ({ page }) => {
    await pickHand(page, ["poder", "carisma"]);
    await page.getByRole("button", { name: "Aceitar o duelo" }).click();
    await expect(page.locator(".df-error")).toHaveText("Escolha três stats diferentes");
    await expect(page).toHaveURL(/\/duel\//);
  });
});

test.describe("nova luta", () => {
  test.beforeEach(async ({ page }) => loginAs(page, U.b));

  test("o hub oferece mesa e treino, sem o formulário de duelo por escrito", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Criar mesa" })).toBeVisible();
    await expect(page.locator("#train-login")).toBeVisible();
    await expect(page.locator(".duel-form")).toHaveCount(0);
    await expect(page.locator(".dl", { hasText: "Últimas lutas" })).toBeVisible();
    await page.locator("#train-login").fill("@Octocat");
    await expect(page.getByRole("button", { name: "Treinar contra @octocat" })).toBeVisible();
  });

  test("treino com login inválido ou organização avisa", async ({ page }) => {
    await page.locator("#train-login").fill("nome com espaço");
    await page.locator(".train button[type=submit]").click();
    await expect(page.locator("#train-help")).toHaveText("Login inválido");
    await page.locator("#train-login").fill("github");
    await page.locator(".train button[type=submit]").click();
    await expect(page.locator("#train-help")).toContainText("organização");
    await expect(page).toHaveURL(/\/battle$/);
  });

  test("a simulação oferece treino e mesa", async ({ page }) => {
    await page.goto("/battle/octocat/torvalds");
    await expect(page.getByRole("button", { name: "Treinar contra @torvalds" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Criar mesa" })).toBeVisible();
  });

  test("hub sem rolagem lateral no celular @phone", async ({ page }) => {
    await noHorizontalScroll(page);
  });
});

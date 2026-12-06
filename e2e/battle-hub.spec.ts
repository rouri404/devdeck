import { expect, test } from "@playwright/test";
import { loginAs, newDuel, noHorizontalScroll, pickHand, U } from "./helpers";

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
    await expect(page.getByText("Algum dos dois não parece um usuário do GitHub")).toBeVisible();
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
    await expect(page.locator(".duel-form")).toHaveCount(0);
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

test.describe("montar a mão", () => {
  test.beforeEach(async ({ page }) => loginAs(page, U.b));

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

  test("mão incompleta não cria duelo", async ({ page }) => {
    await page.locator("#opponent").fill(U.a);
    await pickHand(page, ["poder", "carisma"]);
    await page.locator(".duel-form button[type=submit]").click();
    await expect(page.locator(".df-error")).toHaveText("Escolha três stats diferentes para a sua mão");
    await expect(page).toHaveURL(/\/battle$/);
  });

  test("oponente inexistente, inválido ou organização", async ({ page }) => {
    await newDuel(page, "este-usuario-nao-existe-devdeck-9x", ["poder", "carisma", "sinergia"]);
    await expect(page.locator(".duel-form > .df-error")).toContainText("Não encontramos");
    await newDuel(page, "nome com espaço", ["poder", "carisma", "sinergia"]);
    await expect(page.locator(".duel-form > .df-error")).toContainText("não parece um usuário do GitHub");
    await newDuel(page, "github", ["poder", "carisma", "sinergia"]);
    await expect(page.locator(".duel-form > .df-error")).toContainText("organização");
  });

  test("hub sem rolagem lateral no celular @phone", async ({ page }) => {
    await noHorizontalScroll(page);
  });
});

test.describe("conhecer o oponente", () => {
  test.beforeEach(async ({ page }) => loginAs(page, U.a));

  test("digitar um login mostra a carta, o confronto de tipos e marca os contra-ataques", async ({ page }) => {
    await page.locator("#opponent").fill("torvalds");
    await expect(page.locator(".scout")).toContainText("@torvalds");
    await expect(page.locator(".scout-match")).toContainText(/vence|Sem vantagem/);
    expect(await page.locator(".scout-stats li.top").count()).toBeGreaterThanOrEqual(3);
    expect(await page.locator(".chip-stat.is-counter").count()).toBe(await page.locator(".scout-stats li.top").count());
  });

  test("login inexistente avisa antes de enviar", async ({ page }) => {
    await page.locator("#opponent").fill("este-usuario-nao-existe-devdeck-9x");
    await expect(page.locator(".scout-slot .df-error")).toBeVisible();
  });

  test("erro no envio não apaga o oponente nem a mão", async ({ page }) => {
    await page.locator("#opponent").fill("github");
    await pickHand(page, ["poder", "carisma", "sinergia"]);
    await page.locator(".duel-form button[type=submit]").click();
    await expect(page.locator(".duel-form > .df-error")).toContainText("organização");
    await expect(page.locator("#opponent")).toHaveValue("github");
    await expect(page.locator(".hand-slots .slot.on")).toHaveCount(3);
  });

  test("o próprio login desativa o envio", async ({ page }) => {
    await page.locator("#opponent").fill(U.a.toUpperCase());
    await expect(page.locator(".duel-form button[type=submit]")).toBeDisabled();
    await expect(page.locator(".scout-slot")).toContainText("Essa é a sua carta");
  });

  test("login inválido avisa enquanto digita", async ({ page }) => {
    await page.locator("#opponent").fill("nome com espaço");
    await expect(page.locator(".scout-slot .df-error")).toContainText("não parece um usuário do GitHub");
  });

  test("rivais recentes preenchem o campo", async ({ page }) => {
    await newDuel(page, U.d, ["poder", "carisma", "sinergia"], "Treino");
    await expect(page).toHaveURL(/\/duel\//);
    await page.goto("/battle");
    const chip = page.locator(".rival-chip").first();
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page.locator("#opponent")).toHaveValue((await chip.innerText()).replace("@", ""));
  });

  test("a simulação leva ao duelo com a mão", async ({ page }) => {
    await page.goto("/battle/octocat/torvalds");
    await page.getByRole("link", { name: "Duelar com @torvalds escolhendo a mão" }).click();
    await expect(page.locator("#opponent")).toHaveValue("torvalds");
  });
});

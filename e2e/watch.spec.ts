import { expect, test, type Browser, type BrowserContextOptions } from "@playwright/test";
import { noHorizontalScroll } from "./helpers";

async function open(browser: Browser, login: string | null, opts: BrowserContextOptions = { viewport: { width: 1440, height: 900 } }) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  if (login) await page.goto(`/auth/dev?login=${login}&next=/battle`);
  return { ctx, page };
}

test("assistir: sem ver mãos, com cursores, emojis, limite e silêncio @phone", async ({ browser }, info) => {
  const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } = info.project.use;
  const device = { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor };
  const A = await open(browser, "technoweenie");
  const B = await open(browser, "pjhyett");
  const S = await open(browser, "ezmobius", device);
  const N = await open(browser, null, device);

  await A.page.getByRole("button", { name: "Criar mesa" }).click();
  await expect(A.page.getByRole("heading", { name: "Esperando oponente" })).toBeVisible();
  const url = new URL(A.page.url()).pathname;

  await S.page.goto(url);
  await S.page.getByRole("button", { name: "Só assistir" }).click();
  await expect(S.page.getByText("Você está assistindo")).toBeVisible();

  await B.page.goto(url);
  await B.page.getByRole("button", { name: "Aceitar luta" }).click();
  for (const p of [A.page, B.page]) await p.getByRole("button", { name: "Pronto", exact: true }).click();
  await N.page.goto(url);

  for (const p of [S.page, N.page]) {
    await expect(p.getByText("Você está assistindo")).toBeVisible();
    await expect(p.locator(".lt-backs-c")).toHaveCount(10);
    await expect(p.locator(".lt-hand, .lc-face")).toHaveCount(0);
    await noHorizontalScroll(p);
  }
  await expect(N.page.getByRole("link", { name: "Entre para reagir" })).toBeVisible();
  await expect(N.page.getByRole("group", { name: "Reagir" })).toHaveCount(0);
  await expect(S.page.getByRole("group", { name: "Reagir" })).toBeVisible();
  await expect(A.page.getByRole("group", { name: "Reagir" })).toBeVisible();

  const mid = (await A.page.locator(".lt-mid").boundingBox())!;
  await expect(async () => {
    await A.page.mouse.move(mid.x + Math.random() * mid.width, mid.y + 20, { steps: 3 });
    await expect(N.page.locator('.fx-cursor.is-player[data-who="technoweenie"]')).toBeVisible({ timeout: 700 });
  }).toPass();

  await S.page.getByRole("button", { name: "Reagir com 👏" }).click();
  await expect(A.page.locator(".fx-emoji.is-crowd")).toContainText("👏");
  await S.page.getByRole("button", { name: "Reagir com 🔥" }).click();
  await expect(S.page.locator(".fx-emoji")).not.toContainText(["🔥"]);

  await A.page.getByRole("button", { name: "Silenciar plateia" }).click();
  await S.page.waitForTimeout(3100);
  await S.page.getByRole("button", { name: "Reagir com 😂" }).click();
  await expect(N.page.locator(".fx-emoji", { hasText: "😂" })).toBeVisible();
  await expect(A.page.locator(".fx-emoji", { hasText: "😂" })).toHaveCount(0);

  await B.page.keyboard.press("4");
  await expect(S.page.locator(".fx-emoji.is-player")).toContainText("😱");

  for (const x of [A, B, S, N]) await x.ctx.close();
});

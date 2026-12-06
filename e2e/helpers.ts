import { expect, type Browser, type Page } from "@playwright/test";

export const U = { a: "octocat", b: "torvalds", c: "gaearon", d: "sindresorhus" };

export async function loginAs(page: Page, login: string, next = "/battle") {
  await page.goto(`/auth/dev?login=${login}&next=${encodeURIComponent(next)}`);
  await expect(page.locator(".nav-user summary")).toBeVisible();
}

export async function asUser(browser: Browser, login: string) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await loginAs(page, login);
  return { ctx, page };
}

export async function pickHand(page: Page, stats: string[]) {
  for (const s of stats) await page.locator(".chip-stat", { has: page.locator("strong", { hasText: new RegExp(`^${s}$`) }) }).click();
}

export async function record(page: Page) {
  await page.goto("/battle");
  const read = async (k: string) => Number(await page.locator(".record div", { hasText: k }).locator("dd").innerText());
  return { v: await read("vitórias"), d: await read("derrotas"), e: await read("empates") };
}

export async function newDuel(page: Page, opponent: string, hand: string[], mode: "Desafio" | "Treino" = "Desafio") {
  await page.goto("/battle");
  await page.locator("#opponent").fill(opponent);
  await page.getByRole("radio", { name: mode }).click();
  await pickHand(page, hand);
  await page.locator(".duel-form button[type=submit]").click();
}

export async function noHorizontalScroll(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra).toBe(0);
}

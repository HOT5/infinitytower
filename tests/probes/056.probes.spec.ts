/**
 * 056 Playwright probes — programmatic DOM assertions only, no screenshots.
 * Fresh state (level 1): gated nodes show the level reason, prestige is
 * disabled, automation tree shows the locked note.
 */
import { expect, test } from "playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("http://127.0.0.1:5174/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("research screen shows level reasons at level 1", async ({ page }) => {
  await page.click('button:has-text("Research")');
  await expect(page.locator(".research-screen")).toBeVisible();
  await expect(page.locator(".research-screen")).toContainText("Requires Mining level 8 — you are 1");
  await expect(page.locator(".research-screen")).toContainText("Requires Mining level 20 — you are 1");
});

test("prestige button disabled below level 25; tree locked", async ({ page }) => {
  await expect(page.locator(".mine-prestige-btn")).toBeDisabled();
  await expect(page.locator(".mine-prestige-btn")).toContainText("requires level 25");
  await expect(page.locator(".automation-tree")).toContainText("unlocks on first prestige");
});

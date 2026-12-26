/**
 * @file The editor's two panes scrolling together, which depends on the layout of a real browser.
 */

import type { Locator } from "@playwright/test";

import { LONG_PLAN } from "./fake-github/content.mjs";
import { expect, signIn, test } from "./fixtures";

/**
 * Says how far down a pane is, from 0 at its top to 1 at its bottom.
 * @param pane - The scrolling element.
 * @returns The share of the way.
 */
const scrolled = (pane: Locator): Promise<number> =>
  pane.evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));

/**
 * Scrolls a pane to a share of the way down, as a person would after the last scroll has landed.
 * A scroll is reported a frame after it is made, so moving the other pane sooner would merge the
 * two into one event, which the editor rightly takes for its own.
 * @param pane - The scrolling element.
 * @param share - From 0 at the top to 1 at the bottom.
 */
const scrollTo = (pane: Locator, share: number): Promise<void> =>
  pane.evaluate(async (el, part) => {
    for (let frame = 0; frame < 3; frame += 1) {
      await new Promise(requestAnimationFrame);
    }
    el.scrollTop = part * (el.scrollHeight - el.clientHeight);
  }, share);

test("scrolls the preview with the text, and stops when switched off", async ({ page }) => {
  await signIn(page, `/edit/${LONG_PLAN}`);
  const text = page.getByRole("textbox", { name: "Text" });
  const preview = page.locator("[aria-live=off]");
  await expect(preview.getByRole("heading", { name: "Step 25" })).toBeAttached();

  await scrollTo(text, 1);
  await expect.poll(() => scrolled(preview)).toBeGreaterThan(0.99);
  await scrollTo(text, 0);
  await expect.poll(() => scrolled(preview)).toBeLessThan(0.01);

  await scrollTo(preview, 1);
  await expect.poll(() => scrolled(text)).toBeGreaterThan(0.99);

  await page.getByRole("checkbox", { name: "Scroll the preview with the text" }).uncheck();
  const before = await scrolled(preview);
  await scrollTo(text, 0);
  // Give a wrong scroll the time to happen before saying that none did.
  await page.waitForTimeout(500);
  expect(await scrolled(preview)).toBeCloseTo(before, 3);
});

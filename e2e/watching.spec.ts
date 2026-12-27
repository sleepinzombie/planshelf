/**
 * @file Watching: what each choice in Settings does when a commit reaches the repository while a page
 * is open. Returning to the window is what the tests use to make it check, so they do not wait.
 */

import type { Page } from "@playwright/test";

import { SHORT_PLAN } from "./fake-github/content.mjs";
import { pushFromOutside, textAtHead } from "./fake-github/repository.mjs";
import { expect, signIn, test } from "./fixtures";

/**
 * Chooses what happens on a new commit, and opens the short plan.
 * @param page - The page.
 * @param choice - The name of the choice's button.
 */
const chooseThenRead = async (page: Page, choice: string): Promise<void> => {
  await signIn(page, "/settings");
  const button = page.getByRole("button", { name: choice });
  const stored = page.waitForResponse((response) => response.request().method() === "POST");
  await button.click();
  await (await stored).finished();
  await expect(button).toHaveAttribute("aria-current", "true");
  await page.goto(`/view/${SHORT_PLAN}`);
  await expect(page.locator("#page-title")).toHaveText("Add a cache");
};

/**
 * Commits a line to the short plan from outside, and returns to the window. The event is sent again
 * until the page asks, because one sent before the header's script has started is heard by nobody.
 * @param page - The page.
 */
const pushAndReturn = async (page: Page): Promise<void> => {
  pushFromOutside(SHORT_PLAN, `${textAtHead(SHORT_PLAN)}\nPushed from elsewhere.\n`);
  await expect(async () => {
    const asked = page.waitForResponse("**/api/head", { timeout: 500 });
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await asked;
  }).toPass();
};

test("marks the refresh button, and leaves the page until it is pressed", async ({ page }) => {
  await chooseThenRead(page, "Show a dot");
  await pushAndReturn(page);

  const button = page.getByRole("button", { name: "Refresh, there are new changes" });
  await expect(button).toBeVisible();
  await expect(page.getByText("Pushed from elsewhere.")).toBeHidden();

  // The button is near the right edge of the window, where its longest label has to move along.
  await button.hover();
  const tooltip = page.getByText("Refresh, there are new changes", { exact: true });
  await expect(tooltip).toBeInViewport({ ratio: 1 });
  await button.click();
  await expect(page.getByText("Pushed from elsewhere.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Refresh", exact: true })).toBeVisible();
});

test("updates the page by itself", async ({ page }) => {
  await chooseThenRead(page, "Update automatically");
  await pushAndReturn(page);

  await expect(page.getByText("Pushed from elsewhere.")).toBeVisible();
});

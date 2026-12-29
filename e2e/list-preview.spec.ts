/**
 * @file The preview beside the list: choosing a row shows it and a second click opens the document,
 * the arrow keys take it from row to row, it can be turned off for good, and a narrow screen has none.
 */

import { LONG_PLAN, SHORT_PLAN } from "./fake-github/content.mjs";
import { expect, signIn, test } from "./fixtures";

test.use({ viewport: { width: 1360, height: 800 } });

test("shows the chosen row beside the list, and opens it on a second click", async ({ page }) => {
  await signIn(page, "/entries");
  const row = page.getByRole("main").getByRole("link", { name: /^Add a cache/ });
  const preview = page.getByRole("complementary", { name: "Preview" });

  const before = (await row.boundingBox())!;
  await row.click();
  await expect(preview.getByRole("heading", { name: "Add a cache" })).toBeVisible();
  await expect(preview).toContainText("Keep recent lookups in memory");
  await expect(preview).toContainText("decided to start with a size limit");
  await expect(page).toHaveURL(`/entries?entry=${encodeURIComponent(SHORT_PLAN)}`);
  await expect(row).toHaveAttribute("aria-current", "true");
  await expect(row).toBeFocused();
  // The row stays under the pointer, so the second click lands on it.
  expect(Math.abs((await row.boundingBox())!.y - before.y)).toBeLessThan(1);

  // The address holds it, so it survives a reload, and Back closes it.
  await page.reload();
  await expect(preview.getByRole("heading", { name: "Add a cache" })).toBeVisible();
  await row.click();
  await expect(page).toHaveURL(`/view/${SHORT_PLAN}`);
  await page.goBack();
  await expect(preview.getByRole("heading", { name: "Add a cache" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/entries");
  await expect(preview).toBeHidden();

  // A double click does not wait for the preview.
  await row.dblclick();
  await expect(page).toHaveURL(`/view/${SHORT_PLAN}`);
});

test("follows the arrow keys, with Enter to open and Escape to close", async ({ page }) => {
  await signIn(page, "/entries");
  const rows = page.getByRole("main").locator("a[data-entry]");
  const preview = page.getByRole("complementary", { name: "Preview" });

  await rows.first().focus();
  await expect(preview).toBeHidden();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await expect(preview.getByRole("heading", { name: "Tidy the logging" })).toBeVisible();
  await page.keyboard.press("End");
  await expect(rows.last()).toBeFocused();
  await expect(preview.getByRole("heading", { name: "How the cache works" })).toBeVisible();

  await preview.getByRole("link", { name: "Open the document" }).focus();
  await page.keyboard.press("Escape");
  await expect(preview).toBeHidden();
  await expect(rows.last()).toBeFocused();
  await expect(page).toHaveURL("/entries");

  // Enter follows the link, also straight after a move that has not been asked for yet.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/view/${LONG_PLAN}`);
  await expect(page.getByRole("heading", { level: 1, name: "Tidy the logging" })).toBeVisible();
});

test("can be turned off, which is remembered", async ({ page }) => {
  await signIn(page, "/entries");
  const row = page.getByRole("main").getByRole("link", { name: /^Add a cache/ });
  const preview = page.getByRole("complementary", { name: "Preview" });
  const toggle = page.getByRole("button", { name: "Preview", exact: true });

  await row.click();
  await expect(preview).toBeVisible();
  await toggle.click();
  await expect(preview).toBeHidden();
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(preview).toBeHidden();
  await row.click();
  await expect(page).toHaveURL(`/view/${SHORT_PLAN}`);
});

test("opens the document from a narrow screen, and with a key held in a new tab", async ({
  page,
  context,
}) => {
  await signIn(page, "/entries");
  const row = page.getByRole("main").getByRole("link", { name: /^Add a cache/ });

  const opened = context.waitForEvent("page");
  await row.click({ modifiers: ["ControlOrMeta"] });
  await expect(await opened).toHaveURL(`/view/${SHORT_PLAN}`);

  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto(`/entries?entry=${encodeURIComponent(LONG_PLAN)}`);
  await expect(page.getByRole("complementary", { name: "Preview" })).toBeHidden();
  await row.click();
  await expect(page).toHaveURL(`/view/${SHORT_PLAN}`);
});

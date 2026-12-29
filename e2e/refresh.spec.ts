/**
 * @file Refreshing: after a change made elsewhere, the button shows it on the page, in the sidebar
 * and on the page Back returns to, without a reload. An editor that is rendered again keeps the
 * commit it was loaded at, so it cannot write over that change.
 */

import { LONG_PLAN, SHORT_PLAN } from "./fake-github/content.mjs";
import { pushFromOutside, textAtHead } from "./fake-github/repository.mjs";
import { expect, signIn, test } from "./fixtures";

test("shows a change made elsewhere without reloading the page", async ({ page }) => {
  await signIn(page, "/entries");
  await page.getByRole("link", { name: "Add a cache" }).press("Enter");
  await expect(page.locator("#page-title")).toHaveText("Add a cache");
  await page.evaluate(() => Object.assign(window, { notReloaded: true }));
  const project = page
    .getByRole("navigation", { name: "Projects" })
    .getByRole("link", { name: /example-project/ });
  await expect(project).toContainText("3");
  const drift = page.getByRole("link", { name: /^Drift/ });
  await expect(drift).toHaveAccessibleName("Drift");

  const text = textAtHead(SHORT_PLAN) ?? "";
  pushFromOutside(SHORT_PLAN, `${text}\nPushed from elsewhere.\n`);
  pushFromOutside("plans/example-project/2026-01-06-one-more.md", "# One more\n");
  await page.getByRole("button", { name: "Refresh" }).click();

  await expect(page.getByText("Pushed from elsewhere.")).toBeVisible();
  await expect(project).toContainText("4");
  // The new file has no status and no row in the index.
  await expect(drift).toHaveAccessibleName(/^Drift ?, needing attention: 2$/);
  await page.goBack();
  await expect(page.getByRole("link", { name: /one-more/ })).toBeVisible();
  expect(await page.evaluate(() => "notReloaded" in window)).toBe(true);
});

test("keeps an editor on the commit it was loaded at when the page is rendered again", async ({
  page,
}) => {
  await signIn(page, `/edit/${SHORT_PLAN}`);
  const body = page.getByRole("textbox", { name: "Text" });
  await body.fill(`${await body.inputValue()}\nMy unsaved line.\n`);
  const base = page.locator('input[name="base"]');
  const loadedAt = await base.inputValue();
  pushFromOutside(LONG_PLAN, "# Changed elsewhere\n");

  // There is no button here, so Next's router stands in for whatever else renders the page again.
  const rendered = page.waitForResponse((response) => response.url().includes("/edit/"));
  await page.evaluate(() =>
    (window as unknown as { next: { router: { refresh: () => void } } }).next.router.refresh(),
  );
  await (await rendered).finished();
  await page.getByRole("button", { name: "Review changes" }).click();

  await expect(page.getByText("The repository changed while you were editing")).toBeVisible();
  await expect(base).toHaveValue(loadedAt);
});

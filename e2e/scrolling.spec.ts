/**
 * @file What depends on where things are on the screen: the button back to the top of a long page,
 * and the log entry that is cut off because it is too tall.
 */

import { LONG_PLAN } from "./fake-github/content.mjs";
import { expect, signIn, test } from "./fixtures";

test("offers a way back to the top once a long page is scrolled", async ({ page }) => {
  await signIn(page);
  await page.goto(`/view/${LONG_PLAN}`);
  const back = page.getByRole("button", { name: "Back to top" });
  await expect(page.locator("#page-title")).toBeVisible();
  await expect(back).toHaveCount(0);

  await page.mouse.wheel(0, 3000);
  await back.click();
  await expect(page.locator("#page-title")).toBeFocused();
  await expect(back).toHaveCount(0);
});

test("cuts off a long log entry and shows the rest when asked", async ({ page }) => {
  await signIn(page);
  await page.goto(`/log/${LONG_PLAN}`);
  // Only the long entry has something hidden.
  const more = page.getByRole("button", { name: "Show more" });
  await expect(more).toHaveCount(1);

  await more.click();
  const less = page.getByRole("button", { name: "Show less" });
  await less.click();
  await expect(more).toHaveCount(1);
});

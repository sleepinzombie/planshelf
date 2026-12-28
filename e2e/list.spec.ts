/**
 * @file Narrowing the list: a choice applies as soon as it is made, the address says only what is
 * chosen, Back undoes it, and the details of every row line up.
 */

import { pushFromOutside } from "./fake-github/repository.mjs";
import { expect, signIn, test } from "./fixtures";

test("applies each filter when it is chosen, and Back undoes it", async ({ page }) => {
  await signIn(page, "/entries");
  const status = page.getByRole("status");
  const type = page.getByRole("combobox", { name: "Type" });

  await expect(status).toHaveText("Showing 3 of 3 entries.");
  await type.selectOption("plan");
  await expect(status).toHaveText("Showing 2 of 3 entries.");
  await expect(page).toHaveURL(/\/entries\?type=plan$/);
  // The control the reader is using keeps focus, so the keyboard can go on from it.
  await type.focus();
  await type.selectOption("doc");
  await expect(status).toHaveText("Showing 1 of 3 entries.");
  await expect(type).toBeFocused();

  await page.goBack();
  await expect(status).toHaveText("Showing 2 of 3 entries.");
  await expect(type).toHaveValue("plan");

  await page
    .getByRole("navigation", { name: "Status" })
    .getByRole("link", { name: /^draft/i })
    .click();
  await expect(page).toHaveURL(/\/entries\?type=plan&status=draft$/);
  await expect(status).toHaveText("Showing 1 of 3 entries.");
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/entries\?status=draft$/);
  await expect(type).toHaveValue("");
});

test("groups by project with the details lined up, or lists the newest first", async ({ page }) => {
  pushFromOutside(
    "docs/second-project-with-a-long-name/a-much-longer-name.md",
    "---\ntitle: A title that is a good deal longer than the others are\nstatus: current\nkind: write-up\nupdated: 2026-09-30\n---\n",
  );
  await signIn(page, "/entries");
  const rows = page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: /20\d\d/ });

  await expect(
    page.getByRole("heading", { name: "second-project-with-a-long-name" }),
  ).toBeVisible();
  await expect(rows).toHaveCount(4);
  const lefts = await rows.evaluateAll((items) =>
    items.map(
      (item) => item.querySelector("a > span + span > span + span")!.getBoundingClientRect().x,
    ),
  );
  expect(new Set(lefts).size).toBe(1);

  await page.getByRole("combobox", { name: "Order" }).selectOption("newest");
  await expect(page.getByRole("heading", { name: "second-project-with-a-long-name" })).toBeHidden();
  await expect(rows.first()).toContainText("A title that is a good deal longer");
  await expect(rows.first()).toContainText("second-project-with-a-long-name");

  // A long project name is cut off and does not run over the status beside it.
  await page.setViewportSize({ width: 800, height: 700 });
  const name = (await rows.first().getByText("second-project-with-a-long-name").boundingBox())!;
  const status = (await rows.first().getByText("current").boundingBox())!;
  expect(name.x + name.width).toBeLessThanOrEqual(status.x);
});

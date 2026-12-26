/**
 * @file Writing: editing an entry with its live preview and review, a save refused because the
 * repository moved, and creating a new entry. Each checks what was committed.
 */

import { LONG_PLAN, SHORT_PLAN } from "./fake-github/content.mjs";
import { headCommit, pushFromOutside, textAtHead } from "./fake-github/repository.mjs";
import { expect, signIn, test } from "./fixtures";

test("edits a plan, previews it, reviews it and saves one commit", async ({ page }) => {
  await signIn(page, `/edit/${SHORT_PLAN}`);
  const body = page.getByRole("textbox", { name: "Text" });
  await body.fill(`${await body.inputValue()}\nThe limit is now 200 entries.\n`);
  const preview = page.locator("[aria-live=off]");
  await expect(preview.getByText("The limit is now 200 entries.")).toBeVisible();

  await page.getByLabel("Status").selectOption("done");
  await page.getByRole("button", { name: "Review changes" }).click();
  await expect(page.getByRole("heading", { name: "Review the changes" })).toBeVisible();
  await page.getByRole("button", { name: "Save to the repository" }).click();

  await expect(page).toHaveURL(new RegExp(`/view/${SHORT_PLAN}$`));
  await expect(page.getByText("The limit is now 200 entries.")).toBeVisible();
  expect(textAtHead(SHORT_PLAN)).toContain("status: done");
  expect(textAtHead("INDEX.md")).toContain("![done]");
  expect(headCommit().author.name).toBe("Example Committer");
  expect(headCommit().message).toBe("Update Add a cache");
});

test("refuses to save over a change made elsewhere, and keeps the text", async ({ page }) => {
  await signIn(page, `/edit/${SHORT_PLAN}`);
  const body = page.getByRole("textbox", { name: "Text" });
  await body.fill(`${await body.inputValue()}\nMy unsaved line.\n`);
  pushFromOutside(LONG_PLAN, "# Changed elsewhere\n");

  await page.getByRole("button", { name: "Review changes" }).click();
  await expect(page.getByText("The repository changed while you were editing")).toBeVisible();
  await expect(body).toHaveValue(/My unsaved line\./);
  expect(textAtHead(SHORT_PLAN)).not.toContain("My unsaved line.");
});

test("creates a plan in a new project and adds it to the index", async ({ page }) => {
  await signIn(page, "/new");
  await page.getByLabel("Project", { exact: true }).selectOption({ label: "New project..." });
  await page.getByLabel("Name of the new project").fill("second-project");
  await page.getByRole("textbox", { name: "Title" }).fill("Write it down");
  await page.getByRole("button", { name: "Review changes" }).click();
  await page.getByRole("button", { name: "Save to the repository" }).click();

  await expect(page).toHaveURL(/\/view\/plans\/second-project\/.*-write-it-down\.md$/);
  await expect(page.locator("#page-title")).toHaveText("Write it down");
  expect(textAtHead("INDEX.md")).toContain("## second-project");
  expect(headCommit().message).toBe("Add second-project plan: Write it down");
});

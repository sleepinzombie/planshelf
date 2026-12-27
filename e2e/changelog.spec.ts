/**
 * @file The changelog: the built app shows its version in the account menu and on Settings, and both
 * lead to the page, which reads files that have to be shipped with the server.
 */

import { readFileSync } from "node:fs";

import { expect, signIn, test } from "./fixtures";

const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

test("opens the changelog from the version in the account menu", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: /example/i }).click();
  await page.getByRole("link", { name: `Changelog v${version}` }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();
  const current = page.locator(`[id="v${version}"]`);
  await expect(current.getByText("Current", { exact: true })).toBeVisible();
});

test("says the version on Settings and links to the changelog", async ({ page }) => {
  await signIn(page, "/settings");
  await expect(page.getByRole("heading", { name: `Planshelf ${version}` })).toBeVisible();
  await page.getByRole("link", { name: "See what changed in each version" }).click();

  await expect(page).toHaveURL("/changelog");
});

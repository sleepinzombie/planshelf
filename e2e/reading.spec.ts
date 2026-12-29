/**
 * @file Signing in, reading and finding: the parts of the app that only read the repository.
 */

import { SHORT_PLAN } from "./fake-github/content.mjs";
import { approveAtGitHub, expect, signIn, test } from "./fixtures";

test("signs in through GitHub, shows who is signed in and signs out", async ({ page }) => {
  await approveAtGitHub(page);
  await page.goto("/auth/login?returnTo=%2Fentries");
  await expect(page).toHaveURL(/\/entries$/);
  await expect(page.getByRole("button", { name: "example-user" })).toBeVisible();

  await page.getByRole("button", { name: "example-user" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/auth\/signed-out/);
});

test("reads the repository: the dashboard, a plan and its history", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("link", { name: "example-project" }).first()).toBeVisible();

  await page.goto(`/view/${SHORT_PLAN}`);
  await expect(page.locator("#page-title")).toHaveText("Add a cache");
  await expect(
    page.locator("[data-document-body]").getByText("repeat requests are fast"),
  ).toBeVisible();

  await page.goto(`/history/${SHORT_PLAN}`);
  await expect(page.getByText("Add the example files")).toBeVisible();
});

test("answers 404 for an address it does not have, and asks a stranger to sign in", async ({
  page,
  context,
}) => {
  await signIn(page);
  const response = await page.goto("/no/such/page");
  expect(response?.status()).toBe(404);
  // The fixtures fail the test on a Content Security Policy error, which an unnonced page would raise.
  await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
  await page.getByRole("link", { name: "Go to the start" }).click();
  await expect(page.getByRole("link", { name: "example-project" }).first()).toBeVisible();

  await context.clearCookies();
  const stranger = await page.request.get("/no/such/page", { maxRedirects: 0 });
  expect(stranger.status()).toBe(303);
});

test("finds an entry with the command palette", async ({ page }) => {
  await signIn(page);
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Command palette" });
  await palette.getByRole("combobox").fill("cache");
  // The first row searches for what was typed, and the results follow a short pause later.
  await expect(palette.getByRole("option", { name: /How the cache works/ })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/view\//);
});

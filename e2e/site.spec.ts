/**
 * @file The public home page, on a server that has it on: what a stranger sees, signing in from it
 * and coming back to it after signing out.
 */

import { approveAtGitHub, expect, test } from "./fixtures";

test("shows a stranger the page at /, and takes them to and from the app", async ({ page }) => {
  await page.goto("/welcome");
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("read like it");
  await expect(page.getByRole("link", { name: "Set up your own" }).first()).toBeVisible();

  await approveAtGitHub(page);
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("button", { name: "example-user" })).toBeVisible();

  await page.getByRole("button", { name: "example-user" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("read like it");
  await expect(page).toHaveURL(/localhost:\d+\/$/);
});

test("stays light on a dark system, and leaves other addresses to sign-in", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  const deepLink = await page.request.get("/entries", { maxRedirects: 0 });
  expect(deepLink.status()).toBe(303);
  expect(deepLink.headers().location).toContain("/auth/login?returnTo=%2Fentries");
});

test("stacks its two sides on a phone without scrolling sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in", exact: true })).toBeInViewport();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

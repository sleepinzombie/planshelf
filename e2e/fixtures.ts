/**
 * @file What the end-to-end tests share: a test that starts from the made-up repository and fails on
 * an error in the page, and signing in through the app's real routes with only GitHub's approval
 * page stood in for.
 */

import { expect, test as base, type Page } from "@playwright/test";

import { reset } from "./fake-github/repository.mjs";

/**
 * Stands in for GitHub's approval page: the app's own redirect to GitHub is read, and the browser is
 * sent to the callback with a code and the same `state`, as GitHub would after the user agrees.
 * @param page - The page.
 */
export const approveAtGitHub = async (page: Page): Promise<void> => {
  await page.route("**/auth/login*", async (route) => {
    const response = await route.fetch({ maxRedirects: 0 });
    const authorize = new URL(response.headers().location ?? "");
    const callback = new URL("/auth/callback", route.request().url());
    callback.searchParams.set("code", "e2e-code");
    callback.searchParams.set("state", authorize.searchParams.get("state") ?? "");
    await route.fulfill({
      status: 303,
      headers: { ...response.headers(), location: callback.toString() },
    });
  });
};

/**
 * Signs in and waits for the page that was asked for.
 * @param page - The page.
 * @param returnTo - The path to land on.
 */
export const signIn = async (page: Page, returnTo = "/"): Promise<void> => {
  await approveAtGitHub(page);
  await page.goto(`/auth/login?returnTo=${encodeURIComponent(returnTo)}`);
  await page.waitForURL((url) => url.pathname === returnTo);
};

/**
 * A test that starts from the made-up repository and fails when the page throws or breaks its
 * Content Security Policy.
 */
export const test = base.extend<{ freshRepository: void }>({
  freshRepository: [
    async ({ page }, use) => {
      reset();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error" && /Content Security Policy/i.test(message.text())) {
          errors.push(message.text());
        }
      });
      await use();
      expect(errors, "errors in the page").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

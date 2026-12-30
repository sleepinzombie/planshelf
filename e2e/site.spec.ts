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

test("moves the line in the window by dragging and with the keyboard", async ({ page }) => {
  await page.goto("/");
  const handle = page.getByRole("separator", { name: "Compare the Markdown with the page" });
  await handle.scrollIntoViewIfNeeded();
  const before = await handle.boundingBox();

  await page.mouse.move(before!.x + 20, before!.y + 20);
  await page.mouse.down();
  await page.mouse.move(before!.x - 200, before!.y + 20, { steps: 5 });
  await page.mouse.up();
  expect((await handle.boundingBox())!.x).toBeLessThan(before!.x - 150);

  await handle.press("End");
  await expect(handle).toHaveAttribute("aria-valuenow", "75");
  await handle.press("Enter");
  await expect(handle).toHaveAttribute("aria-valuenow", "50");
});

test("can be found and shared, unlike every other page", async ({ page, request }) => {
  const response = await page.goto("/");
  expect(response?.headers()["x-robots-tag"]).toBe("index, follow");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /localhost:\d+\/?$/);

  // A link preview asks for the picture without a session.
  const picture = await page.locator('meta[property="og:image"]').getAttribute("content");
  const image = await request.get(picture!, { maxRedirects: 0 });
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");

  const signedOut = await page.goto("/auth/signed-out");
  expect(signedOut?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test("links to its sections from the header", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Set up", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your files stay on GitHub." })).toBeInViewport();
});

for (const width of [1024, 390]) {
  test(`does not scroll sideways at ${width} pixels wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("keeps its links in a menu on a phone, which closes on Escape and after a section link", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "Menu", exact: true });
  const signInLink = page.getByRole("link", { name: "Sign in", exact: true });
  await expect(signInLink).toBeHidden();

  await open.click();
  await expect(signInLink).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(signInLink).toBeHidden();

  await open.click();
  await page.getByRole("link", { name: "Set up", exact: true }).click();
  await expect(signInLink).toBeHidden();
  await expect(page.getByRole("heading", { name: "Your files stay on GitHub." })).toBeInViewport();
});

test.describe("without a script", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test("shows the whole page, and the menu still opens", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "History you can follow." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your files stay on GitHub." })).toBeVisible();

    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("link", { name: "Sign in", exact: true })).toBeVisible();
  });
});

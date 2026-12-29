/**
 * @file The reader's layout, which only a real browser has: the panel beside the text on a wide screen
 * and folded above it on a narrow one, and the tabs in the header, clear of what is already there.
 */

import { LONG_PLAN, SHORT_PLAN } from "./fake-github/content.mjs";
import { expect, signIn, test } from "./fixtures";

test("shows the details and contents beside the text on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await signIn(page, `/view/${LONG_PLAN}`);
  const panel = page.getByRole("complementary", { name: "About this document" });

  // The panel is a folded block that the stylesheet shows without opening it.
  await expect(panel.getByText("Details and contents")).toBeHidden();
  await expect(panel.getByText("Status")).toBeVisible();
  const text = (await page.locator("[data-document-body]").boundingBox())!;
  const beside = (await panel.boundingBox())!.x - text.x - text.width;
  expect(beside).toBeGreaterThan(0);
  // The text fills the width up to the panel, however wide the window is.
  expect(beside).toBeLessThan(50);
});

test("keeps the start of the panel in view at the start of the document, in a short window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await signIn(page, `/view/${LONG_PLAN}`);
  const panel = page.getByRole("complementary", { name: "About this document" });
  const marked = panel.locator("[aria-current=location]");

  await expect(marked).toHaveText("Summary");
  await expect(panel.getByText("Status")).toBeInViewport();
  await panel.getByRole("link", { name: "Step 20" }).click();
  await expect(marked).toHaveText("Step 20");
  await expect(marked).toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(panel.getByText("Status")).toBeInViewport();
});

test("folds them above the text on a phone, so the text starts on the first screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, `/view/${SHORT_PLAN}`);
  const panel = page.getByRole("complementary", { name: "About this document" });

  await expect(panel.getByText("Started")).toBeHidden();
  await expect(page.locator("[data-document-body] p").first()).toBeInViewport({ ratio: 1 });
  await panel.getByText("Details and contents").click();
  await expect(panel.getByText("Started")).toBeVisible();
});

for (const kind of ["view", "history", "changes"]) {
  test(`keeps the tabs of the ${kind} page clear of the breadcrumbs and the refresh button`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await signIn(page, `/${kind}/${LONG_PLAN}`);
    const tabs = page.getByRole("navigation", { name: "This document" });

    await expect(tabs.getByRole("link", { name: "Log" })).toBeVisible();
    const box = (await tabs.boundingBox())!;
    const trail = (await page.getByRole("navigation", { name: "Breadcrumb" }).boundingBox())!;
    const refresh = (await page.getByRole("button", { name: "Refresh" }).boundingBox())!;
    expect(trail.width).toBeGreaterThan(100);
    expect(trail.x + trail.width).toBeLessThanOrEqual(box.x);
    expect(box.x + box.width).toBeLessThanOrEqual(refresh.x);
    expect(Math.abs(box.y + box.height / 2 - refresh.y - refresh.height / 2)).toBeLessThan(2);
  });
}

test("keeps the tabs in the header when the page scrolls, and when it is pulled past its top", async ({
  page,
}) => {
  await signIn(page, `/view/${LONG_PLAN}`);
  const tabs = page.getByRole("navigation", { name: "This document" });
  const refresh = page.getByRole("button", { name: "Refresh" });
  /**
   * Measures how far the middle of the tabs is from the middle of a button in the header.
   * @returns The distance in pixels.
   */
  const apart = async (): Promise<number> => {
    const [a, b] = [(await tabs.boundingBox())!, (await refresh.boundingBox())!];
    return Math.abs(a.y + a.height / 2 - b.y - b.height / 2);
  };

  await page.evaluate(() => window.scrollTo(0, 2000));
  await expect(tabs).toBeInViewport({ ratio: 1 });
  expect(await apart()).toBeLessThan(2);
  // A test cannot pull the page as a trackpad does, so the page is pushed down as that would.
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.body.style.paddingTop = "60px";
  });
  expect((await refresh.boundingBox())!.y).toBeGreaterThan(60);
  expect(await apart()).toBeLessThan(2);
});

test.describe("the line beside the text", () => {
  test("is dragged to resize the panel, and the width is there after a reload", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await signIn(page, `/view/${LONG_PLAN}`);
    const panel = page.getByRole("complementary", { name: "About this document" });
    const line = page.getByRole("separator", { name: "Resize the panel" });
    /**
     * Measures the panel.
     * @returns Its width in whole pixels.
     */
    const width = async (): Promise<number> => Math.round((await panel.boundingBox())!.width);
    /**
     * Drags the line across the text.
     * @param by - How far, in pixels, to the right.
     */
    const drag = async (by: number): Promise<void> => {
      const { x } = (await panel.boundingBox())!;
      await page.mouse.move(x, 450);
      await page.mouse.down();
      await page.mouse.move(x + by / 2, 300);
      await page.mouse.move(x + by, 500);
      await page.mouse.up();
    };

    expect(await width()).toBe(288);
    await drag(-150);
    expect(await width()).toBe(438);
    expect(await page.evaluate(() => getSelection()?.toString())).toBe("");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(line).toHaveAttribute("aria-valuenow", "438");

    // The server sends the width, so it is right before any script runs.
    const html = await (await page.request.get(`/view/${LONG_PLAN}`)).text();
    expect(html).toContain('width="438" height="0"');
    await page.reload();
    expect(await width()).toBe(438);
    await page.goto(`/view/${SHORT_PLAN}`);
    expect(await width()).toBe(438);

    // Neither side can be dragged away.
    await drag(-900);
    expect(await width()).toBe(640);
    await drag(600);
    expect(await width()).toBe(224);
    await line.dblclick({ position: { x: 6, y: 300 } });
    expect(await width()).toBe(288);
    await page.reload();
    expect(await width()).toBe(288);
  });

  test("is moved with the keyboard, and keeps its share of a smaller window", async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await signIn(page, `/view/${LONG_PLAN}`);
    const line = page.getByRole("separator", { name: "Resize the panel" });

    await line.focus();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.keyboard.press("ArrowLeft");
    await expect(line).toHaveAttribute("aria-valuenow", "304");
    await page.keyboard.press("End");
    await expect(line).toHaveAttribute("aria-valuenow", "640");
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(line).toHaveAttribute("aria-valuenow", "512");
    await expect(line).toHaveAttribute("aria-valuemax", "512");
    const panel = page.getByRole("complementary", { name: "About this document" });
    expect(Math.round((await panel.boundingBox())!.width)).toBe(512);
    await page.keyboard.press("Enter");
    await expect(line).toHaveAttribute("aria-valuenow", "288");
    await page.setViewportSize({ width: 1000, height: 900 });
    await expect(line).toBeHidden();
  });
});

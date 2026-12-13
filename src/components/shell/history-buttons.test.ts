/**
 * @file Tests for the Back and Forward buttons in the header, with the page the reader is on set
 * by the test.
 */

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { current } from "@/test/next-navigation";
import { html } from "@/test/render";

import { HistoryButtons } from "./history-buttons";

vi.mock("next/navigation", async (importOriginal) =>
  (await import("@/test/next-navigation")).navigationMock(
    await importOriginal<typeof import("next/navigation")>(),
  ),
);

describe("HistoryButtons", () => {
  /**
   * Renders the buttons on a page.
   * @param path - The page's path.
   * @returns The HTML.
   */
  const on = (path: string): string => {
    current.path = path;
    try {
      return html(createElement(HistoryButtons));
    } finally {
      current.path = null;
    }
  };

  it("is a link to the page one step up that says where it goes, so it works without a script", () => {
    const doc = on("/view/plans/example-project/a.md");
    const history = on("/history/plans/example-project/a.md");

    /**
     * Checks that the page has a link to an address with a label, whatever order its attributes are in.
     * @param markup - The HTML.
     * @param href - Where the link goes.
     * @param label - What the link is called.
     * @returns Whether it is there.
     */
    const goesTo = (markup: string, href: string, label: string): boolean =>
      markup
        .split("<a ")
        .some((tag) => tag.includes(`href="${href}"`) && tag.includes(`aria-label="${label}"`));

    expect(goesTo(doc, "/entries?project=example-project", "Back to example-project")).toBe(true);
    expect(goesTo(history, "/view/plans/example-project/a.md", "Back to a.md")).toBe(true);
    expect(goesTo(on("/entries"), "/", "Back to Dashboard")).toBe(true);
  });

  it("has nothing to go back to on the dashboard before the browser says there is history", () => {
    const out = on("/");

    expect(out).not.toContain("<a ");
    expect(out).toMatch(/<button [^>]*aria-label="Back"[^>]*aria-disabled="true"/);
  });

  it("has a Forward button that is disabled until there is somewhere to go forward to, and is left out on a phone", () => {
    const out = on("/entries");

    expect(out).toMatch(/<button [^>]*aria-label="Forward"[^>]*aria-disabled="true"/);
    expect(out).toContain('class="hidden sm:contents"');
  });
});

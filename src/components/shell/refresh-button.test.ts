/**
 * @file Tests for where the refresh button shows. What it does needs a server and a browser, so
 * that is tested end to end.
 */

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { current } from "@/test/next-navigation";
import { html } from "@/test/render";

import { RefreshButton } from "./refresh-button";

vi.mock("next/navigation", async (importOriginal) =>
  (await import("@/test/next-navigation")).navigationMock(
    await importOriginal<typeof import("next/navigation")>(),
  ),
);

describe("RefreshButton", () => {
  /**
   * Renders the button on a page.
   * @param path - The page's path.
   * @returns The HTML.
   */
  const on = (path: string): string => {
    current.path = path;
    return html(createElement(RefreshButton));
  };

  it("is on the pages that show the repository", () => {
    for (const path of ["/", "/entries", "/view/plans/example/a.md", "/view/docs/new/edit.md"]) {
      expect(on(path), path).toContain('aria-label="Refresh"');
    }
  });

  it("is left off the pages with a form, where it would not show the newer text", () => {
    for (const path of ["/new", "/edit/plans/example/a.md"]) {
      expect(on(path), path).toBe("");
    }
  });
});

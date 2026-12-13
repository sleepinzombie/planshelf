/**
 * @file Tests for the frame around every page: the sidebar beside the page, and the width the
 * sidebar has when it is collapsed.
 */

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { html } from "@/test/render";

import { AppFrame } from "./app-frame";

vi.mock("next/navigation", async (importOriginal) =>
  (await import("@/test/next-navigation")).navigationMock(
    await importOriginal<typeof import("next/navigation")>(),
  ),
);

describe("AppFrame sidebar width", () => {
  /**
   * Renders the frame.
   * @param collapsed - Whether it starts collapsed.
   * @returns The HTML.
   */
  const frame = (collapsed?: boolean): string => {
    const props = { sidebar: "SIDEBAR", children: "PAGE", collapsed };
    return html(createElement(AppFrame, props));
  };

  it("starts open unless the server says the sidebar was collapsed, so the first response is the right width", () => {
    expect(frame()).toContain('data-collapsed="false"');
    expect(frame(true)).toContain('data-collapsed="true"');
    expect(frame(true)).toContain("lg:data-[collapsed=true]:grid-cols-[4rem_minmax(0,1fr)]");
  });
});

describe("AppFrame", () => {
  it("puts the sidebar beside the page from the lg width and keeps it out of reach until opened on a phone", () => {
    const props = { sidebar: "SIDEBAR", children: "PAGE" };
    const out = html(createElement(AppFrame, props));

    expect(out).toMatch(/<aside [^>]*id="sidebar"[^>]*class="[^"]*lg:sticky[^"]*max-lg:invisible/);
    expect(out).toContain("SIDEBAR");
    expect(out).toContain("PAGE");
    expect(out).toMatch(/<button [^>]*aria-expanded="false"[^>]*aria-controls="sidebar"/);
    expect(out).toContain('<nav aria-label="Breadcrumb"');
  });
});

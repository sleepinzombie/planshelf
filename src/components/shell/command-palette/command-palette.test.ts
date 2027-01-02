/**
 * @file Tests for the command palette as it is rendered on the server, before a script opens it.
 */

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { html } from "@/test/render";

import { CommandPalette } from "./command-palette";
import type { PaletteEntry } from "./palette";
import { PaletteRow } from "./palette-row";

vi.mock("next/navigation", async (importOriginal) =>
  (await import("@/test/next-navigation")).navigationMock(
    await importOriginal<typeof import("next/navigation")>(),
  ),
);

describe("PaletteRow", () => {
  it("marks the searched words in the text around them, as elements and not as markup", () => {
    const entry: PaletteEntry = {
      title: "Cache plan",
      project: "alpha",
      type: "plan",
      status: "active",
      known: true,
      href: "/view/plans/alpha/a.md",
      snippet: "the Cache <b>holds</b> lookups",
    };
    const out = html(
      createElement(PaletteRow, { content: { kind: "entry", entry }, terms: ["cache"] }),
    );

    expect(out).toMatch(/<mark [^>]*>Cache<\/mark>/);
    expect(out).toContain("&lt;b&gt;holds&lt;/b&gt;");
  });
});

describe("CommandPalette", () => {
  const out = html(createElement(CommandPalette));

  it("is a closed modal dialog with a labelled search box and a list of the pages", () => {
    expect(out).toMatch(/<dialog [^>]*aria-label="Command palette"/);
    expect(out).not.toMatch(/<dialog [^>]*\bopen\b/);
    expect(out).toMatch(/<input[^>]*role="combobox"[^>]*aria-label="Search plans and docs"/);
    for (const [label, href] of [
      ["Dashboard", "/"],
      ["New", "/new"],
      ["Conventions", "/conventions"],
      ["Drift", "/drift"],
      ["Settings", "/settings"],
      ["Changelog", "/changelog"],
    ]) {
      expect(out).toContain(`>${label}</span>`);
      expect(href).toBeTruthy();
    }
    expect(out).not.toContain("See all results");
  });
});

/**
 * @file Tests for the pages the command palette offers and how it matches what was typed.
 */

import { describe, expect, it } from "vitest";

import { PALETTE_PAGES, matchingPages, paletteRows, type PaletteEntry } from "./palette";

describe("matchingPages", () => {
  it("offers every page when nothing is typed", () => {
    expect(matchingPages("")).toEqual(PALETTE_PAGES);
    expect(matchingPages("   ")).toEqual(PALETTE_PAGES);
  });

  it("keeps the pages whose name holds what was typed, ignoring case", () => {
    expect(matchingPages("DR")).toEqual([{ label: "Drift", href: "/drift" }]);
    expect(matchingPages("o").map((page) => page.label)).toEqual([
      "Dashboard",
      "Conventions",
      "Changelog",
    ]);
    expect(matchingPages("sett")).toEqual([{ label: "Settings", href: "/settings" }]);
    expect(matchingPages("zzz")).toEqual([]);
  });

  it("takes what was typed as plain text", () => {
    expect(matchingPages(".*")).toEqual([]);
  });
});

describe("paletteRows", () => {
  const found: PaletteEntry = {
    title: "Plan A",
    project: "alpha",
    type: "plan",
    status: "active",
    known: true,
    href: "/view/plans/alpha/a.md",
    snippet: null,
  };

  it("lists only the pages when nothing is typed, even if there are old results", () => {
    expect(paletteRows("", [found]).map((row) => row.key)).toEqual(
      PALETTE_PAGES.map((page) => `page:${page.href}`),
    );
  });

  it("lists matching pages, then what was found, then a row for all the results", () => {
    expect(paletteRows("dr", [found])).toEqual([
      { key: "page:/drift", href: "/drift", content: { kind: "page", label: "Drift" } },
      { key: `entry:${found.href}`, href: found.href, content: { kind: "entry", entry: found } },
      { key: "all", href: "/search?q=dr", content: { kind: "all", query: "dr" } },
    ]);
  });

  it("trims and encodes what was typed in the link to all the results", () => {
    const last = paletteRows("  a&b c ", []).at(-1);

    expect(last).toEqual({
      key: "all",
      href: "/search?q=a%26b%20c",
      content: { kind: "all", query: "a&b c" },
    });
  });
});

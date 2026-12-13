/**
 * @file Tests for the pages the command palette offers and how it matches what was typed.
 */

import { describe, expect, it } from "vitest";

import { PALETTE_PAGES, matchingPages } from "./palette";

describe("matchingPages", () => {
  it("offers every page when nothing is typed", () => {
    expect(matchingPages("")).toEqual(PALETTE_PAGES);
    expect(matchingPages("   ")).toEqual(PALETTE_PAGES);
  });

  it("keeps the pages whose name holds what was typed, ignoring case", () => {
    expect(matchingPages("DR")).toEqual([{ label: "Drift", href: "/drift" }]);
    expect(matchingPages("o").map((page) => page.label)).toEqual(["Dashboard", "Conventions"]);
    expect(matchingPages("zzz")).toEqual([]);
  });

  it("takes what was typed as plain text", () => {
    expect(matchingPages(".*")).toEqual([]);
  });
});

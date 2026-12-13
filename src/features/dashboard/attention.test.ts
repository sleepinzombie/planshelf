/**
 * @file Tests for finding what needs attention on the dashboard. The entries are made up.
 */

import { describe, expect, it } from "vitest";

import { everyStatusEntries as entries } from "@/test/entries";

import { attentionItems } from "./attention";

describe("attentionItems", () => {
  const drift = [
    {
      kind: "missing-row" as const,
      path: "plans/alpha/a.md",
      message: "plans/alpha/a.md has no row in INDEX.md",
    },
  ];

  it("lists the drift and every entry whose status nobody knows", () => {
    expect(attentionItems({ entries, drift, hasIndex: true })).toEqual([
      "plans/alpha/a.md has no row in INDEX.md",
      "plans/beta/2026-01-05-odd.md has the status 'current', which is not a status a plan can have",
      "docs/beta/bare.md has no status, which is not a status a doc can have",
    ]);
  });

  it("says once that there is no index, instead of listing every file", () => {
    const items = attentionItems({ entries: entries.slice(0, 2), drift: [], hasIndex: false });

    expect(items).toEqual(["The repository has no INDEX.md, so none of its entries has a row."]);
  });

  it("has nothing to say about an empty repository, or one where everything is in order", () => {
    expect(attentionItems({ entries: [], drift: [], hasIndex: false })).toEqual([]);
    expect(attentionItems({ entries: entries.slice(1, 2), drift: [], hasIndex: true })).toEqual([]);
  });
});

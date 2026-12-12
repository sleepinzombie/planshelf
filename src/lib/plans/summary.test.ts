/**
 * @file Tests for counting entries per project and status, and for finding what needs attention.
 * The entries are made up.
 */

import { describe, expect, it } from "vitest";

import { everyStatusEntries as entries } from "@/test/entries";

import { attentionItems, driftReport, summarise } from "./summary";

describe("summarise", () => {
  it("counts each project's entries by status, and by other when the status is not one its type has", () => {
    expect(summarise(entries)).toEqual([
      {
        project: "alpha",
        counts: { draft: 1, active: 2, done: 1, current: 1, archived: 1 },
        other: 0,
        total: 6,
      },
      { project: "beta", counts: { abandoned: 1, outdated: 1 }, other: 2, total: 4 },
    ]);
    expect(summarise([])).toEqual([]);
  });
});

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

describe("driftReport", () => {
  const drift = [
    {
      kind: "missing-row" as const,
      path: "docs/alpha/notes.md",
      message: "docs/alpha/notes.md has no row",
    },
    {
      kind: "status-differs" as const,
      path: "plans/alpha/2026-01-01-a.md",
      message: "plans/alpha/2026-01-01-a.md is 'active' in its file but 'draft' in INDEX.md",
    },
    {
      kind: "missing-file" as const,
      path: "plans/alpha/gone.md",
      message: "INDEX.md links plans/alpha/gone.md, which does not exist",
    },
  ];

  it("groups the problems by kind and says which files exist", () => {
    const { noIndex, groups } = driftReport({ entries, drift, hasIndex: true });

    expect(noIndex).toBe(false);
    expect(groups.map((group) => [group.kind, group.items.length])).toEqual([
      ["missing-row", 1],
      ["status-differs", 1],
      ["missing-file", 1],
      ["unknown-status", 2],
    ]);
    expect(groups[2]!.items[0]!.exists).toBe(false);
    expect(groups[0]!.items[0]!.exists).toBe(true);
  });

  it("reports exactly what the dashboard reports", () => {
    const input = { entries, drift, hasIndex: true };
    const messages = driftReport(input).groups.flatMap((group) =>
      group.items.map((item) => item.message),
    );

    expect([...messages].sort()).toEqual([...attentionItems(input)].sort());
  });

  it("leaves out empty groups, and has none when everything is in order", () => {
    expect(driftReport({ entries: entries.slice(1, 2), drift: [], hasIndex: true })).toEqual({
      noIndex: false,
      groups: [],
    });
  });

  it("says there is no index instead of listing a missing row for every file", () => {
    const { noIndex, groups } = driftReport({
      entries: entries.slice(0, 2),
      drift,
      hasIndex: false,
    });

    expect(noIndex).toBe(true);
    expect(groups).toEqual([]);
  });
});

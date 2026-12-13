/**
 * @file Tests for grouping what needs attention for the drift page. The entries are made up.
 */

import { describe, expect, it } from "vitest";

import { everyStatusEntries as entries } from "@/test/entries";

import { driftReport } from "./drift";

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

  it("lists every problem it was given and every status nobody knows, with the message of each", () => {
    const messages = driftReport({ entries, drift, hasIndex: true }).groups.flatMap((group) =>
      group.items.map((item) => item.message),
    );

    expect([...messages].sort()).toEqual(
      [
        "INDEX.md links plans/alpha/gone.md, which does not exist",
        "docs/alpha/notes.md has no row",
        "docs/beta/bare.md has no status, which is not a status a doc can have",
        "plans/alpha/2026-01-01-a.md is 'active' in its file but 'draft' in INDEX.md",
        "plans/beta/2026-01-05-odd.md has the status 'current', which is not a status a plan can have",
      ].sort(),
    );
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

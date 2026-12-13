/**
 * @file Tests for reading the index file and for finding where it disagrees with the files. The
 * entries and the index are made up.
 */

import { describe, expect, it } from "vitest";

import { readEntry } from "./entries";
import { findDrift, parseIndexRows } from "./index-file";

describe("parseIndexRows", () => {
  const index = [
    "# Index",
    "",
    "## example-project",
    "",
    "| Status | Created | Updated | Plan |",
    "| --- | --- | --- | --- |",
    "| ![active](https://img.example/badge/active.svg) | 2026-01-02 | 2026-01-05 | [A plan: with a colon](plans/example-project/a.md) |",
    "| ![draft](https://img.example/badge/draft.svg) | 2026-01-03 | 2026-01-03 | [Another](plans/example-project/b.md) |",
    "| no badge on this row | 2026-01-03 | 2026-01-03 | [Third](plans/example-project/c.md) |",
    "| ![current](x) | reference | 2026-01-04 | [A doc](docs/example-project/d.md) |",
    "",
    "Prose that links [a plan](plans/example-project/prose.md) is not a row.",
    "",
    "```",
    "| ![draft](x) | 2026-01-01 | 2026-01-01 | [Example](plans/example-project/in-a-fence.md) |",
    "```",
    "",
    "| Not an entry | [Elsewhere](https://example.com/plans/x.md) |",
  ].join("\n");

  it("maps each linked entry to the status in its badge, and nothing else", () => {
    expect([...parseIndexRows(index)]).toEqual([
      ["plans/example-project/a.md", "active"],
      ["plans/example-project/b.md", "draft"],
      ["plans/example-project/c.md", ""],
      ["docs/example-project/d.md", "current"],
    ]);
  });

  it("lets a later row win when a path appears twice", () => {
    const twice = "| ![draft](x) | [A](plans/p/a.md) |\n| ![done](x) | [A again](plans/p/a.md) |\n";

    expect([...parseIndexRows(twice)]).toEqual([["plans/p/a.md", "done"]]);
    expect(parseIndexRows("").size).toBe(0);
  });
});

describe("findDrift", () => {
  /**
   * Builds an entry with a given status.
   * @param path - The entry's path.
   * @param status - Its status.
   * @returns The entry.
   */
  const entry = (path: string, status: string) => readEntry(path, `---\nstatus: ${status}\n---\n`)!;
  const entries = [
    entry("plans/alpha/a.md", "active"),
    entry("plans/alpha/b.md", "draft"),
    entry("plans/beta/c.md", "done"),
  ];

  it("finds nothing when the files and the index agree", () => {
    const rows = new Map([
      ["plans/alpha/a.md", "active"],
      ["plans/alpha/b.md", "draft"],
      ["plans/beta/c.md", "done"],
    ]);

    expect(findDrift(entries, rows)).toEqual([]);
  });

  it("finds a file with no row, a status that differs and a row with no file", () => {
    const rows = new Map([
      ["plans/alpha/a.md", "draft"],
      ["plans/beta/c.md", "done"],
      ["plans/beta/gone.md", "draft"],
    ]);

    expect(findDrift(entries, rows).map((problem) => [problem.kind, problem.message])).toEqual([
      ["status-differs", "plans/alpha/a.md is 'active' in its file but 'draft' in INDEX.md"],
      ["missing-row", "plans/alpha/b.md has no row in INDEX.md"],
      ["missing-file", "INDEX.md links plans/beta/gone.md, which does not exist"],
    ]);
  });

  it("limits the check to one project when asked", () => {
    const rows = new Map([["plans/beta/gone.md", "draft"]]);

    expect(findDrift(entries, rows, "alpha").map((problem) => problem.path)).toEqual([
      "plans/alpha/a.md",
      "plans/alpha/b.md",
    ]);
    expect(findDrift(entries, rows, "beta").map((problem) => problem.path)).toEqual([
      "plans/beta/c.md",
      "plans/beta/gone.md",
    ]);
  });

  it("calls every file undocumented when there is no index at all", () => {
    expect(findDrift(entries, new Map()).map((problem) => problem.kind)).toEqual([
      "missing-row",
      "missing-row",
      "missing-row",
    ]);
  });
});

/**
 * @file Tests for what the dashboard and the list are made of: reading filters from a query
 * string, applying them, ordering the list, counting entries per project and finding what needs
 * attention. The entries are made up.
 */

import { describe, expect, it } from "vitest";

import { readEntry, type Entry } from "./entries";
import { applyFilters, hasKnownStatus, listHref, parseFilters, sortForList } from "./filters";
import { attentionItems, driftReport, summarise } from "./summary";

/**
 * Builds an entry from a path and some front matter fields.
 * @param path - The entry's path.
 * @param fields - Front matter lines, such as `status: draft`.
 * @returns The entry.
 */
const entry = (path: string, ...fields: string[]): Entry =>
  readEntry(path, `---\n${fields.join("\n")}\n---\n`)!;

const entries = [
  entry("plans/alpha/2026-01-03-c.md", "title: C", "status: draft", "created: 2026-01-03"),
  entry("plans/alpha/2026-01-01-a.md", "title: A", "status: active", "created: 2026-01-01"),
  entry("plans/alpha/2026-01-02-b.md", "title: B", "status: active", "created: 2026-01-02"),
  entry("plans/alpha/2025-12-01-old.md", "title: Old", "status: done", "created: 2025-12-01"),
  entry(
    "docs/alpha/notes.md",
    "title: Notes",
    "status: current",
    "kind: reference",
    "updated: 2026-01-09",
  ),
  entry(
    "docs/alpha/design.md",
    "title: Design",
    "status: archived",
    "kind: write-up",
    "updated: 2026-01-05",
  ),
  entry("plans/beta/2026-01-04-x.md", "title: X", "status: abandoned", "created: 2026-01-04"),
  entry(
    "docs/beta/ref.md",
    "title: Ref",
    "status: outdated",
    "kind: reference",
    "updated: 2026-01-06",
  ),
  entry("plans/beta/2026-01-05-odd.md", "title: Odd", "status: current", "created: 2026-01-05"),
  entry("docs/beta/bare.md", "title: Bare"),
];

describe("parseFilters", () => {
  it("reads each filter, takes the first of a repeated one and ignores a type it does not know", () => {
    expect(
      parseFilters({
        project: "alpha",
        type: "doc",
        status: ["active", "draft"],
        kind: "reference",
      }),
    ).toEqual({
      project: "alpha",
      type: "doc",
      status: "active",
      kind: "reference",
    });
    expect(parseFilters({ type: "everything" }).type).toBe("");
    expect(parseFilters({})).toEqual({ project: "", type: "", status: "", kind: "" });
  });

  it("trims a value and cuts a very long one, so a query string cannot make a huge page", () => {
    expect(parseFilters({ project: "  alpha  " }).project).toBe("alpha");
    expect(parseFilters({ project: "x".repeat(5000) }).project).toHaveLength(100);
    expect(parseFilters({ project: [] }).project).toBe("");
  });
});

describe("applyFilters", () => {
  const none = parseFilters({});

  it("shows the statuses worth reading by default, and anything with a status nobody knows", () => {
    expect(applyFilters(entries, none).map((e) => e.title)).toEqual([
      "C",
      "A",
      "B",
      "Notes",
      "Ref",
      "Odd",
      "Bare",
    ]);
  });

  it("shows everything for the status all, and exactly one status when given one", () => {
    expect(applyFilters(entries, parseFilters({ status: "all" }))).toHaveLength(entries.length);
    expect(applyFilters(entries, parseFilters({ status: "done" })).map((e) => e.title)).toEqual([
      "Old",
    ]);
    expect(applyFilters(entries, parseFilters({ status: "weird" }))).toEqual([]);
  });

  it("combines filters, and an unknown project or kind matches nothing instead of failing", () => {
    const all = { status: "all" };

    expect(
      applyFilters(entries, parseFilters({ ...all, project: "alpha", type: "plan" })),
    ).toHaveLength(4);
    expect(
      applyFilters(entries, parseFilters({ ...all, type: "doc", kind: "reference" })).map(
        (e) => e.title,
      ),
    ).toEqual(["Notes", "Ref"]);
    expect(applyFilters(entries, parseFilters({ project: "nowhere" }))).toEqual([]);
    expect(applyFilters(entries, parseFilters({ kind: "decision" }))).toEqual([]);
  });
});

describe("sortForList", () => {
  it("orders by project, plans before docs, the most useful status first, then the newest first", () => {
    expect(sortForList(entries).map((e) => e.title)).toEqual([
      "B",
      "A",
      "C",
      "Old",
      "Notes",
      "Design",
      "X",
      "Odd",
      "Ref",
      "Bare",
    ]);
  });

  it("does not change the list it is given", () => {
    const before = entries.map((e) => e.path);
    sortForList(entries);

    expect(entries.map((e) => e.path)).toEqual(before);
  });
});

describe("hasKnownStatus", () => {
  it("is true only for a status the entry's own type can have", () => {
    expect(hasKnownStatus(entry("plans/p/a.md", "status: active"))).toBe(true);
    expect(hasKnownStatus(entry("docs/p/a.md", "status: current"))).toBe(true);
    expect(hasKnownStatus(entry("plans/p/a.md", "status: current"))).toBe(false);
    expect(hasKnownStatus(entry("docs/p/a.md", "status: active"))).toBe(false);
    expect(hasKnownStatus(entry("docs/p/a.md", "title: No status"))).toBe(false);
  });
});

describe("listHref", () => {
  it("leaves out empty filters and escapes the rest", () => {
    expect(listHref({})).toBe("/entries");
    expect(listHref({ project: "alpha", status: "" })).toBe("/entries?project=alpha");
    expect(listHref({ project: "a&b=c d", status: "all" })).toBe(
      "/entries?project=a%26b%3Dc+d&status=all",
    );
  });

  it("makes links that parseFilters reads back as the same filters", () => {
    const filters = {
      project: "a b/c",
      type: "plan" as const,
      status: "active",
      kind: "reference",
    };
    const query = Object.fromEntries(new URL(listHref(filters), "https://x.example").searchParams);

    expect(parseFilters(query)).toEqual(filters);
  });
});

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

/**
 * @file Tests for reading the list's filters from a query string, applying them, and ordering the
 * list. The entries are made up.
 */

import { describe, expect, it } from "vitest";

import { everyStatusEntries as entries } from "@/test/entries";

import { applyFilters, parseChosen, parseFilters, sortForList } from "./filters";
import { listHref } from "@/lib/navigation/hrefs";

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
      sort: "",
    });
    expect(parseFilters({ type: "everything" }).type).toBe("");
    expect(parseFilters({ sort: "newest" }).sort).toBe("newest");
    expect(parseFilters({ sort: "oldest" }).sort).toBe("");
    expect(parseFilters({})).toEqual({ project: "", type: "", status: "", kind: "", sort: "" });
  });

  it("trims a value and cuts a very long one, so a query string cannot make a huge page", () => {
    expect(parseFilters({ project: "  alpha  " }).project).toBe("alpha");
    expect(parseFilters({ project: "x".repeat(5000) }).project).toHaveLength(100);
    expect(parseFilters({ project: [] }).project).toBe("");
  });
});

describe("parseChosen", () => {
  it("reads the path of an entry, and nothing that cannot be one", () => {
    expect(parseChosen({ entry: "plans/alpha/2026-01-01-a.md" })).toBe(
      "plans/alpha/2026-01-01-a.md",
    );
    for (const entry of [undefined, "", "README.md", "plans/../a.md", ["plans/alpha/a.md"]]) {
      expect(parseChosen({ entry })).toBeNull();
    }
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

  it("orders by the date alone when asked for the newest, with entries that have none last", () => {
    expect(sortForList(entries, "newest").map((e) => e.title)).toEqual([
      "Notes",
      "Ref",
      "Design",
      "Odd",
      "X",
      "C",
      "B",
      "A",
      "Old",
      "Bare",
    ]);
  });

  it("does not change the list it is given", () => {
    const before = entries.map((e) => e.path);
    sortForList(entries);

    expect(entries.map((e) => e.path)).toEqual(before);
  });
});

describe("listHref", () => {
  it("makes links that parseFilters reads back as the same filters", () => {
    const filters = {
      project: "a b/c",
      type: "plan" as const,
      status: "active",
      kind: "reference",
      sort: "newest" as const,
    };
    const query = Object.fromEntries(new URL(listHref(filters), "https://x.example").searchParams);

    expect(parseFilters(query)).toEqual(filters);
  });
});

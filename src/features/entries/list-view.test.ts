/**
 * @file Tests for what the entry list shows, worked out from made-up entries and filters: which
 * entries pass, how many finished ones are left out, what the form offers and which chips show.
 */

import { describe, expect, it } from "vitest";

import { everyStatusEntries as entries } from "@/test/entries";

import { parseFilters } from "./filters";
import { activeFilters, listView } from "./list-view";

describe("listView", () => {
  it("lists what is worth reading, and says how many finished or retired entries are left out", () => {
    const view = listView(entries, parseFilters({}));

    expect(view.shown.map((entry) => entry.title)).toEqual(
      expect.arrayContaining(["A", "B", "C", "Notes", "Odd", "Bare"]),
    );
    expect(view.shown.map((entry) => entry.title)).not.toContain("Old");
    expect(view.hidden).toBe(entries.length - view.shown.length);
    expect(view.hidden).toBeGreaterThan(0);
  });

  it("hides nothing that a status filter asked for", () => {
    const view = listView(entries, parseFilters({ status: "done" }));

    expect(view.shown.map((entry) => entry.title)).toEqual(["Old"]);
    expect(view.hidden).toBe(0);
  });

  it("offers every project once, and every status that no plan or doc can have", () => {
    const view = listView(entries, parseFilters({}));

    expect(view.projects).toEqual(["alpha", "beta"]);
    expect(view.unusual).toEqual([]);
    expect(
      listView(
        [...entries, ...entries.slice(0, 1).map((entry) => ({ ...entry, status: "paused" }))],
        parseFilters({}),
      ).unusual,
    ).toEqual(["paused"]);
  });
});

describe("activeFilters", () => {
  it("makes a chip for each filter that is set, which leads to the list without it", () => {
    expect(activeFilters(parseFilters({ project: "alpha", status: "all" }))).toEqual([
      { label: "Project: alpha", without: "/entries?status=all" },
      { label: "Status: all", without: "/entries?project=alpha" },
    ]);
    expect(activeFilters(parseFilters({}))).toEqual([]);
  });
});

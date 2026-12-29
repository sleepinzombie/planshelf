/**
 * @file Tests for what the entry list shows, worked out from made-up entries and filters: which
 * entries pass and how they are grouped, how many finished ones are left out, and which tabs show.
 */

import { describe, expect, it } from "vitest";

import { entry, everyStatusEntries as entries } from "@/test/entries";

import { parseFilters } from "./filters";
import { listView } from "./list-view";

/**
 * Lists the groups by project, with the titles in each.
 * @param query - The query parameters.
 * @returns A project and its titles for each group.
 */
const grouped = (query: Record<string, string>) =>
  listView(entries, parseFilters(query)).groups.map((group) => [
    group.project,
    group.entries.map(({ title }) => title),
  ]);

describe("listView", () => {
  it("groups what is worth reading by project, and says how many entries are left out", () => {
    const view = listView(entries, parseFilters({}));

    expect(grouped({})).toEqual([
      ["alpha", ["B", "A", "C", "Notes"]],
      ["beta", ["Odd", "Ref", "Bare"]],
    ]);
    expect(view.shown).toBe(7);
    expect(view.hidden).toBe(3);
  });

  it("hides nothing that a status filter asked for", () => {
    expect(grouped({ status: "done" })).toEqual([["alpha", ["Old"]]]);
    expect(listView(entries, parseFilters({ status: "done" })).hidden).toBe(0);
  });

  it("does not group one project, or a list with the newest first", () => {
    expect(grouped({ project: "beta" })).toEqual([[null, ["Odd", "Ref", "Bare"]]]);
    expect(grouped({ sort: "newest" })).toEqual([
      [null, ["Notes", "Ref", "Odd", "C", "B", "A", "Bare"]],
    ]);
  });

  it("has no group when nothing matches", () => {
    expect(grouped({ project: "nowhere" })).toEqual([]);
  });

  it("offers every project once, whatever the filters are", () => {
    expect(listView(entries, parseFilters({ project: "beta" })).projects).toEqual([
      "alpha",
      "beta",
    ]);
  });
});

describe("the tabs", () => {
  /**
   * Lists the tabs.
   * @param query - The query parameters.
   * @param from - The entries.
   * @returns Each tab's status and count.
   */
  const tabs = (query: Record<string, string>, from = entries) =>
    listView(from, parseFilters(query)).tabs.map(({ status, count }) => [status, count]);

  it("counts each status that has entries, in the order the statuses are shown", () => {
    expect(tabs({})).toEqual([
      ["", 7],
      ["all", 10],
      ["active", 2],
      ["draft", 1],
      ["done", 1],
      ["abandoned", 1],
      ["current", 2],
      ["outdated", 1],
      ["archived", 1],
    ]);
  });

  it("counts within the other filters, and keeps them and the order in each address", () => {
    const query = { project: "alpha", type: "doc", sort: "newest" };

    expect(tabs(query)).toEqual([
      ["", 1],
      ["all", 2],
      ["current", 1],
      ["archived", 1],
    ]);
    expect(listView(entries, parseFilters(query)).tabs.at(-1)?.href).toBe(
      "/entries?project=alpha&type=doc&status=archived&sort=newest",
    );
  });

  it("keeps the tab being shown when it has no entries, so the reader sees where they are", () => {
    const view = listView(entries, parseFilters({ type: "doc", status: "done" }));

    expect(view.tabs.filter((tab) => tab.current)).toMatchObject([{ status: "done", count: 0 }]);
  });

  it("has a tab for a status a file uses by mistake, so the file can be found", () => {
    const paused = entry("plans/alpha/2026-01-07-p.md", "status: paused");

    expect(tabs({}, [...entries, paused]).at(-1)).toEqual(["paused", 1]);
  });
});

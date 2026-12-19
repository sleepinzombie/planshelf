/**
 * @file Tests for arranging a log into days for the timeline.
 */

import { describe, expect, it } from "vitest";

import { groupLog, latestOf } from "./log-groups";

describe("groupLog", () => {
  it("puts the newest day first and the later entry of a day first", () => {
    const groups = groupLog([
      { date: "2026-01-01", body: "first" },
      { date: "2026-01-02", body: "second a" },
      { date: "2026-01-02", body: "second b" },
      { date: "2026-01-10", body: "third" },
    ]);

    expect(groups.map((group) => group.date)).toEqual(["2026-01-10", "2026-01-02", "2026-01-01"]);
    expect(groups[1]?.items.map((item) => item.entry.body)).toEqual(["second b", "second a"]);
  });

  it("groups days that are not next to each other in the file", () => {
    const groups = groupLog([
      { date: "2026-01-02", body: "a" },
      { date: "2026-01-01", body: "b" },
      { date: "2026-01-02", body: "c" },
    ]);

    expect(groups.map((group) => [group.date, group.items.length])).toEqual([
      ["2026-01-02", 2],
      ["2026-01-01", 1],
    ]);
  });

  it("puts entries with no date last, in file order", () => {
    const groups = groupLog([
      { date: null, body: "note one" },
      { date: "2026-01-01", body: "a" },
      { date: null, body: "note two" },
    ]);

    expect(groups.map((group) => group.date)).toEqual(["2026-01-01", null]);
    expect(groups[1]?.items.map((item) => item.entry.body)).toEqual(["note one", "note two"]);
  });

  it("gives each entry its tags", () => {
    const [group] = groupLog([{ date: "2026-01-01", body: "v1.0.0 released" }]);

    expect(group?.items[0]?.tags).toEqual({ tags: ["release"], version: "v1.0.0" });
  });

  it("returns no groups for no entries", () => {
    expect(groupLog([])).toEqual([]);
  });
});

describe("latestOf", () => {
  it("picks the newest entries across days, with their dates", () => {
    const latest = latestOf(
      [
        { date: "2026-01-01", body: "a" },
        { date: "2026-01-02", body: "b" },
        { date: "2026-01-02", body: "c" },
        { date: null, body: "note" },
      ],
      3,
    );

    expect(latest.map((item) => [item.date, item.entry.body])).toEqual([
      ["2026-01-02", "c"],
      ["2026-01-02", "b"],
      ["2026-01-01", "a"],
    ]);
  });

  it("returns everything when there are fewer entries than asked for", () => {
    expect(latestOf([{ date: null, body: "note" }], 5)).toHaveLength(1);
  });
});

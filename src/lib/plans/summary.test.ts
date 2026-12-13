/**
 * @file Tests for counting entries per project and status. The entries are made up.
 */

import { describe, expect, it } from "vitest";

import { everyStatusEntries as entries } from "@/test/entries";

import { summarise } from "./summary";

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

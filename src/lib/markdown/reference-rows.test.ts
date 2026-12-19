/**
 * @file Tests for joining the references a document mentions with what its log says about them.
 */

import { describe, expect, it } from "vitest";

import type { LogEntry } from "./log";
import { rowsOf } from "./reference-rows";

const REPO = "example-owner/example-repo";

/**
 * Builds the references a document mentions, each once.
 * @param numbers - The numbers, in the repository of the document.
 * @param repo - The repository.
 * @returns The mentioned references.
 */
const mentioned = (numbers: number[], repo = REPO) =>
  numbers.map((number) => ({ reference: { repo, number }, count: 1 }));

describe("rowsOf", () => {
  it("gives the first and last date of the log entries that name a reference", () => {
    const log: LogEntry[] = [
      { date: "2026-02-09", body: "#1 is in review" },
      { date: "2026-02-03", body: "opened #1" },
      { date: "2026-02-12", body: "#1 went out" },
    ];

    expect(rowsOf(mentioned([1]), log, [REPO])).toMatchObject([
      { first: "2026-02-03", last: "2026-02-12", merged: false },
    ]);
  });

  it("marks a reference merged when a Merged entry names it and no other", () => {
    const log: LogEntry[] = [{ date: "2026-02-12", body: "#1 is merged" }];

    expect(rowsOf(mentioned([1, 2]), log, [REPO])).toMatchObject([
      { merged: true },
      { merged: false, first: null },
    ]);
  });

  it("gives an entry that names two references dates but no merged marker", () => {
    const log: LogEntry[] = [{ date: "2026-02-12", body: "#1 and #2 are merged" }];

    expect(rowsOf(mentioned([1, 2]), log, [REPO])).toMatchObject([
      { merged: false, first: "2026-02-12" },
      { merged: false, first: "2026-02-12" },
    ]);
  });

  it("counts the same reference twice in one entry as one reference", () => {
    const log: LogEntry[] = [{ date: "2026-02-12", body: "#1 merged, see #1" }];

    expect(rowsOf(mentioned([1]), log, [REPO])).toMatchObject([{ merged: true }]);
  });

  it("ignores references in code and links, which the linker leaves alone", () => {
    const log: LogEntry[] = [
      { date: "2026-02-12", body: "`#1` and [see #1](https://example.com/x) and ```\n#1\n```" },
    ];

    expect(rowsOf(mentioned([1]), log, [REPO])).toMatchObject([{ first: null, merged: false }]);
  });

  it("ignores undated entries, and reads the explicit form in a document with several repositories", () => {
    const log: LogEntry[] = [
      { date: null, body: "#1" },
      { date: "2026-02-12", body: "a/b#1 merged and #1" },
    ];

    expect(rowsOf(mentioned([1], "a/b"), log, [REPO, "c/d"])).toMatchObject([
      { first: "2026-02-12", merged: true },
    ]);
  });

  it("gives rows with no dates when there is no log", () => {
    expect(rowsOf(mentioned([1]), null, [REPO])).toEqual([
      { reference: { repo: REPO, number: 1 }, count: 1, first: null, last: null, merged: false },
    ]);
  });
});

/**
 * @file Tests for choosing the earlier version a document is compared with: a named version, a
 * date, or the version before the latest one. The commits are made up.
 */

import { describe, expect, it } from "vitest";

import type { HistoryCommit } from "@/lib/github/reader/types";

import { chooseSince } from "./changes-since";

/**
 * Makes a commit.
 * @param letter - One character that stands for the commit's SHA.
 * @param date - When it was made.
 * @returns The commit.
 */
const commit = (letter: string, date: string): HistoryCommit => ({
  sha: letter.repeat(40),
  date,
  author: "",
  message: letter,
});

// Newest first, as the reader lists them.
const commits = [
  commit("d", "2026-12-10T08:00:00Z"),
  commit("c", "2026-12-01T23:59:59Z"),
  commit("b", "2026-11-20T00:00:00Z"),
  commit("a", "2026-11-01T12:00:00Z"),
];

describe("chooseSince", () => {
  it("uses the version before the latest one when nothing is asked", () => {
    expect(chooseSince(commits, { since: null, date: null })).toEqual({
      status: "ok",
      since: commits[1],
      beforeFirst: false,
    });
  });

  it("has no earlier version for a file with one commit or none", () => {
    expect(chooseSince(commits.slice(0, 1), { since: null, date: null })).toMatchObject({
      since: null,
    });
    expect(chooseSince([], { since: null, date: null })).toMatchObject({ since: null });
  });

  it("uses a named version, and refuses one that did not change the file", () => {
    expect(chooseSince(commits, { since: "b".repeat(40), date: null })).toMatchObject({
      since: commits[2],
    });
    expect(chooseSince(commits, { since: "e".repeat(40), date: null })).toEqual({
      status: "not-found",
    });
  });

  it("prefers a named version over a date", () => {
    expect(chooseSince(commits, { since: "a".repeat(40), date: "2026-12-20" })).toMatchObject({
      since: commits[3],
    });
  });

  it("uses the newest version made on or before the end of a date", () => {
    expect(chooseSince(commits, { since: null, date: "2026-12-01" })).toMatchObject({
      since: commits[1],
      beforeFirst: false,
    });
    expect(chooseSince(commits, { since: null, date: "2026-11-30" })).toMatchObject({
      since: commits[2],
    });
    expect(chooseSince(commits, { since: null, date: "2027-01-01" })).toMatchObject({
      since: commits[0],
    });
  });

  it("uses the first version, and says so, when the date is before it", () => {
    expect(chooseSince(commits, { since: null, date: "2026-10-31" })).toEqual({
      status: "ok",
      since: commits[3],
      beforeFirst: true,
    });
  });

  it("skips a commit whose date could not be read", () => {
    const odd = [commit("c", ""), commit("b", "2026-11-20T00:00:00Z")];

    expect(chooseSince(odd, { since: null, date: "2026-12-01" })).toMatchObject({ since: odd[1] });
  });
});

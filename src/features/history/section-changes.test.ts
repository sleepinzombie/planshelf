/**
 * @file Tests for comparing two versions of a document section by section: what counts as added,
 * removed, edited or renamed, where each change is listed, and the limits. The text is made up.
 */

import { describe, expect, it } from "vitest";

import { MAX_DIFF_LINES } from "@/lib/diff/diff";
import { compareSections } from "./section-changes";

/**
 * Compares two versions and summarises what changed.
 * @param before - The older text.
 * @param after - The newer text.
 * @returns The status and title of each changed section, in order.
 */
const summary = (before: string, after: string): string[] =>
  compareSections(before, after).changes.map((c) => `${c.status}: ${c.title}`);

describe("compareSections", () => {
  const base = "Intro.\n\n## One\n\nalpha\n\n## Two\n\nbeta\n\n## Three\n\ngamma\n";

  it("lists nothing when the versions are the same, even with different line endings", () => {
    expect(summary(base, base)).toEqual([]);
    expect(summary(base, base.replace(/\n/g, "\r\n"))).toEqual([]);
  });

  it("lists a section edited in place, with the lines that changed and their numbers", () => {
    const [only, ...rest] = compareSections(base, base.replace("beta", "beta changed")).changes;

    expect(rest).toEqual([]);
    expect(only).toMatchObject({ status: "edited", title: "Two", added: 1, removed: 1 });
    const lines = only?.rows?.filter((row) => row.type !== "gap");
    expect(lines?.find((row) => row.type === "remove")).toMatchObject({ text: "beta", oldNo: 9 });
    expect(lines?.find((row) => row.type === "add")).toMatchObject({
      text: "beta changed",
      newNo: 9,
    });
  });

  it("numbers lines by where the section is in each version when text was added above it", () => {
    const after = `New.\n\n## Zero\n\nz\n\n${base.replace("beta", "beta changed")}`;

    const two = compareSections(base, after).changes.find((c) => c.title === "Two");

    expect(two?.rows?.find((row) => row.type === "remove")).toMatchObject({ oldNo: 9 });
    expect(two?.rows?.find((row) => row.type === "add")).toMatchObject({ newNo: 15 });
  });

  it("lists an added section with all its lines added, and a removed one with all its lines removed", () => {
    const added = compareSections(base, `${base}\n## Four\n\ndelta\n`).changes;
    const removed = compareSections(base, base.replace("## Two\n\nbeta\n\n", "")).changes;

    expect(added.map((c) => [c.status, c.title, c.added, c.removed])).toEqual([
      ["added", "Four", 3, 0],
    ]);
    expect(added[0]?.anchor).toBe("user-content-four");
    expect(removed.map((c) => [c.status, c.title, c.added, c.removed])).toEqual([
      ["removed", "Two", 0, 3],
    ]);
    expect(removed[0]?.anchor).toBeNull();
  });

  it("does not call the section before an added one edited because a blank line follows it now", () => {
    expect(summary("## A\n\ntext", "## A\n\ntext\n\n## B\n\nmore\n")).toEqual(["added: B"]);
  });

  it("keeps a removed section where it was, between its neighbours", () => {
    expect(summary(base, base.replace("## Two\n\nbeta\n\n", "").replace("gamma", "g"))).toEqual([
      "removed: Two",
      "edited: Three",
    ]);
    expect(summary(base, `${base.replace("## Two\n\nbeta\n\n", "")}\n## Four\n\nd\n`)).toEqual([
      "removed: Two",
      "added: Four",
    ]);
  });

  it("reports the top of the file when the front matter changes", () => {
    const before = "---\ntitle: T\nupdated: 2026-01-01\n---\n## One\n\na\n";
    const after = "---\ntitle: T\nupdated: 2026-01-02\n---\n## One\n\na\n";

    expect(summary(before, after)).toEqual(["edited: Top of the file"]);
  });

  it("calls a section renamed when only its heading changed, and links it by its new heading", () => {
    const [renamed, ...rest] = compareSections(base, base.replace("## Two", "## Second")).changes;

    expect(rest).toEqual([]);
    expect(renamed).toMatchObject({
      status: "renamed",
      title: "Second",
      previousTitle: "Two",
      anchor: "user-content-second",
      added: 1,
      removed: 1,
    });
  });

  it("does not call a heading renamed when its body changed too", () => {
    expect(summary(base, base.replace("## Two\n\nbeta", "## Second\n\nbeta two"))).toEqual([
      "removed: Two",
      "added: Second",
    ]);
  });

  it("does not pair sections that have no body, because they only look alike", () => {
    expect(summary("## A\n\n## B\n", "## C\n\n## D\n")).toEqual([
      "removed: A",
      "removed: B",
      "added: C",
      "added: D",
    ]);
  });

  it("tells repeated headings apart by their order", () => {
    const before = "## Log\n\nfirst\n\n## Log\n\nsecond\n";
    const after = "## Log\n\nfirst\n\n## Log\n\nsecond, edited\n";

    const { changes } = compareSections(before, after);

    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ status: "edited", anchor: "user-content-log-1" });
  });

  it("refuses versions with too many lines, and lists nothing for them", () => {
    const big = "line\n".repeat(MAX_DIFF_LINES + 1);

    expect(compareSections(big, "x")).toEqual({ changes: [], tooLarge: true });
    expect(compareSections("x", big)).toEqual({ changes: [], tooLarge: true });
  });

  it("says a section is too large to show when only that section is", () => {
    const before = `## Big\n\n${"a\n".repeat(3000)}`;
    const after = `## Big\n\n${"b\n".repeat(3000)}`;

    const [big] = compareSections(before, after).changes;

    expect(big).toMatchObject({ status: "edited", title: "Big", rows: null });
  });
});

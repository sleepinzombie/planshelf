/**
 * @file Tests for comparing two versions of a file line by line, and for leaving out the unchanged
 * stretches. The texts are made up.
 */

import { describe, expect, it } from "vitest";

import { MAX_DIFF_LINES, diffLines, splitRows, withContext } from "./diff";

/**
 * Summarises a comparison as one short text per line.
 * @param lines - The lines of a comparison.
 * @returns For each line a marker, the text and the two line numbers.
 */
const brief = (lines: ReturnType<typeof diffLines>): string[] =>
  (lines ?? []).map(
    (line) =>
      `${line.type === "add" ? "+" : line.type === "remove" ? "-" : " "}${line.text}@${line.oldNo ?? ""}:${line.newNo ?? ""}`,
  );

describe("diffLines", () => {
  it("marks what was kept, removed and added, and numbers each side", () => {
    expect(brief(diffLines("a\nb\nc\n", "a\nx\nc\nd\n"))).toEqual([
      " a@1:1",
      "-b@2:",
      "+x@:2",
      " c@3:3",
      "+d@:4",
    ]);
  });

  it("finds a moved block as a removal and an addition, and keeps the longest common part", () => {
    expect(
      brief(diffLines("1\n2\n3\n4\n", "3\n4\n1\n2\n")).filter((l) => l[0] === " "),
    ).toHaveLength(2);
  });

  it("treats a missing final line break as no difference, and every kind of line break alike", () => {
    expect(diffLines("a\nb", "a\nb\n")!.every((line) => line.type === "same")).toBe(true);
    expect(diffLines("a\r\nb\rc", "a\nb\nc")!.every((line) => line.type === "same")).toBe(true);
  });

  it("handles an empty side", () => {
    expect(brief(diffLines("", "a\nb\n"))).toEqual(["+a@:1", "+b@:2"]);
    expect(brief(diffLines("a\n", ""))).toEqual(["-a@1:"]);
    expect(diffLines("", "")).toEqual([]);
  });

  it("keeps blank lines and white space as they are", () => {
    expect(brief(diffLines("a\n\n  b\n", "a\n\n b\n"))).toEqual([
      " a@1:1",
      " @2:2",
      "-  b@3:",
      "+ b@:3",
    ]);
  });

  it("gives up on a version with too many lines, and on one too hard to compare", () => {
    const many = "x\n".repeat(MAX_DIFF_LINES + 1);
    const a = Array.from({ length: 3000 }, (_, i) => `a${i}`).join("\n");
    const b = Array.from({ length: 3000 }, (_, i) => `b${i}`).join("\n");

    expect(diffLines(many, "y")).toBeNull();
    expect(diffLines("y", many)).toBeNull();
    expect(diffLines(a, b)).toBeNull();
  });

  it("compares large files that mostly agree without giving up", () => {
    const base = Array.from({ length: 4000 }, (_, i) => `line ${i}`);
    const changed = [...base];
    changed[2000] = "changed";
    const result = diffLines(base.join("\n"), changed.join("\n"));

    expect(result?.filter((line) => line.type !== "same")).toHaveLength(2);
  });
});

describe("withContext", () => {
  const lines = diffLines(
    Array.from({ length: 20 }, (_, i) => `l${i}`).join("\n"),
    Array.from({ length: 20 }, (_, i) => (i === 10 ? "changed" : `l${i}`)).join("\n"),
  )!;

  it("keeps a few lines around each change and collapses the rest into gaps", () => {
    const rows = withContext(lines, 2);

    expect(rows[0]).toEqual({ type: "gap", skipped: 8 });
    expect(rows.filter((row) => row.type !== "gap")).toHaveLength(6);
    expect(rows.at(-1)).toEqual({ type: "gap", skipped: 7 });
  });

  it("shows everything when the changes are close together, and nothing when there are none", () => {
    expect(withContext(lines, 100).some((row) => row.type === "gap")).toBe(false);
    expect(withContext(diffLines("a\nb\n", "a\nb\n")!, 3)).toEqual([{ type: "gap", skipped: 2 }]);
  });
});

describe("splitRows", () => {
  /**
   * Builds a line of the comparison.
   * @param type - Whether it is kept, added or removed.
   * @param text - The line.
   * @param oldNo - Its number in the old version.
   * @param newNo - Its number in the new version.
   * @returns The line.
   */
  const line = (
    type: "same" | "add" | "remove",
    text: string,
    oldNo: number | null,
    newNo: number | null,
  ) => ({
    type,
    text,
    oldNo,
    newNo,
  });

  it("sets a run of removed lines beside the run of added lines that follows it", () => {
    const rows = splitRows([
      line("same", "a", 1, 1),
      line("remove", "b", 2, null),
      line("remove", "c", 3, null),
      line("add", "B", null, 2),
      line("same", "d", 4, 3),
    ]);

    expect(
      rows.map((row) => (row.type === "pair" ? [row.left?.text, row.right?.text] : "gap")),
    ).toEqual([
      ["a", "a"],
      ["b", "B"],
      ["c", undefined],
      ["d", "d"],
    ]);
  });

  it("puts lines that were only added or only removed on their own side, and keeps gaps in place", () => {
    const rows = splitRows([
      { type: "gap", skipped: 2 },
      line("add", "x", null, 1),
      line("same", "y", 1, 2),
      line("remove", "z", 2, null),
    ]);

    expect(rows[0]).toEqual({ type: "gap", skipped: 2 });
    expect(rows[1]).toMatchObject({ left: null, right: { text: "x" } });
    expect(rows[3]).toMatchObject({ left: { text: "z" }, right: null });
    expect(rows).toHaveLength(4);
  });
});

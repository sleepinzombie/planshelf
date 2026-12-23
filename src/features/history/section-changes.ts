/**
 * @file Compares two versions of a document one section at a time, so a long plan that keeps
 * changing can be caught up on by what moved: which sections were added, removed, edited or
 * renamed, and the lines that changed in each. It runs on the server over text that has already
 * been read, so it asks GitHub for nothing, and it keeps the limits of the line comparison.
 */

import { MAX_DIFF_LINES, diffLines, linesOf, withContext, type DiffRow } from "@/lib/diff/diff";
import { splitSections, type Section } from "./sections";

/** One section that is not the same in both versions. */
export type SectionChange = {
  /** Whether the section is new, gone, changed in place, or has only a new heading. */
  status: "added" | "removed" | "edited" | "renamed";
  /** The section's heading in the newer version, or in the older one for a removed section. */
  title: string;
  /** The heading it had before, for a renamed section. */
  previousTitle: string | null;
  /** The id of the section's heading in the current document, or null when it has none to link to. */
  anchor: string | null;
  /** How many lines were added. */
  added: number;
  /** How many lines were removed. */
  removed: number;
  /** The changed lines with a few around each, numbered as in the whole document. Null when the section is too large to compare. */
  rows: DiffRow[] | null;
};

/** What comparing two versions found. */
export type SectionComparison = {
  /** The changed sections, in the order of the newer version. */
  changes: SectionChange[];
  /** Whether either version has too many lines to compare. Then there are no changes to list. */
  tooLarge: boolean;
};

/**
 * Moves the line numbers of a section's rows to where the section sits in each document.
 * @param rows - The rows, numbered from the start of the section.
 * @param oldStart - The number of the section's first line in the older version.
 * @param newStart - The number of the section's first line in the newer version.
 * @returns The rows with document line numbers.
 */
const numbered = (rows: readonly DiffRow[], oldStart: number, newStart: number): DiffRow[] =>
  rows.map((row) =>
    row.type === "gap"
      ? row
      : {
          ...row,
          oldNo: row.oldNo === null ? null : row.oldNo + oldStart - 1,
          newNo: row.newNo === null ? null : row.newNo + newStart - 1,
        },
  );

/**
 * Describes how one section changed.
 * @param status - What kind of change it is.
 * @param before - The section in the older version, if it is there.
 * @param after - The section in the newer version, if it is there.
 * @returns The change.
 */
const change = (
  status: SectionChange["status"],
  before: Section | undefined,
  after: Section | undefined,
): SectionChange => {
  const lines = diffLines(before?.lines.join("\n") ?? "", after?.lines.join("\n") ?? "");
  return {
    status,
    title: (after ?? before)?.title ?? "",
    previousTitle: status === "renamed" ? (before?.title ?? null) : null,
    anchor: after?.anchor ?? null,
    added: lines?.filter((line) => line.type === "add").length ?? 0,
    removed: lines?.filter((line) => line.type === "remove").length ?? 0,
    rows: lines ? numbered(withContext(lines), before?.start ?? 1, after?.start ?? 1) : null,
  };
};

/**
 * The part of a section after its heading, which is what a renamed section still has in common.
 * @param section - A section.
 * @returns The text below the heading line, trimmed.
 */
const bodyOf = (section: Section): string => section.lines.slice(1).join("\n").trim();

/**
 * Compares two versions of a document section by section.
 * @param before - The older version's text.
 * @param after - The newer version's text.
 * @returns The sections that changed, or that the versions are too large to compare.
 * @example
 * compareSections("## A\nold\n", "## A\nnew\n").changes.map((c) => [c.status, c.title]);
 * // [["edited", "A"]]
 */
export const compareSections = (before: string, after: string): SectionComparison => {
  if (linesOf(before).length > MAX_DIFF_LINES || linesOf(after).length > MAX_DIFF_LINES) {
    return { changes: [], tooLarge: true };
  }
  const older = splitSections(before);
  const newer = splitSections(after);
  const oldByKey = new Map(older.map((section) => [section.key, section]));
  const newKeys = new Set(newer.map((section) => section.key));
  const goneSections = older.filter((section) => !newKeys.has(section.key));
  // Each entry is placed by the position of the newer section it follows, so a removed section
  // stays where it was instead of moving to the end.
  const placed: { position: number; order: number; item: SectionChange }[] = [];
  const renamedFrom = new Set<Section>();
  for (const [index, section] of newer.entries()) {
    const match = oldByKey.get(section.key);
    const body = bodyOf(section);
    const renamed =
      match || body === ""
        ? undefined
        : goneSections.find((gone) => !renamedFrom.has(gone) && bodyOf(gone) === body);
    if (renamed) {
      renamedFrom.add(renamed);
    }
    const changed = match
      ? change("edited", match, section)
      : change(renamed ? "renamed" : "added", renamed, section);
    // Text that differs only in how its lines end is the same text as far as a reader can tell.
    if (changed.added + changed.removed > 0 || changed.rows === null) {
      placed.push({ position: index * 2, order: 0, item: changed });
    }
  }
  const newKeyIndex = new Map(newer.map((section, index) => [section.key, index]));
  let anchor = -1;
  for (const [order, section] of older.entries()) {
    if (newKeyIndex.has(section.key)) {
      anchor = newKeyIndex.get(section.key) as number;
    } else if (!renamedFrom.has(section)) {
      placed.push({ position: anchor * 2 + 1, order, item: change("removed", section, undefined) });
    }
  }
  placed.sort((a, b) => a.position - b.position || a.order - b.order);
  return { changes: placed.map((entry) => entry.item), tooLarge: false };
};

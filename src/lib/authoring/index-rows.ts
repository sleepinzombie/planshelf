/**
 * @file Adds and changes rows of the repository's index file, the way `scripts/add-plan` does, and
 * touches nothing else in it. The index lists each project under its own heading, with its plans in
 * a table straight under the heading and its docs in a table after a bold Docs line, newest first.
 */

import type { EntryType } from "@/lib/catalog/entries";
import type { FrontMatter } from "@/lib/catalog/front-matter";

// The badge colours are the repository's own, so the raw Markdown reads and renders the same.
const BADGE_COLOURS: Record<string, string> = {
  draft: "6E7781",
  active: "2EA043",
  done: "1F6FEB",
  abandoned: "lightgrey",
  current: "1A7F37",
  outdated: "BF8700",
  archived: "lightgrey",
};

const TABLES = {
  plan: { header: "| Status | Created | Updated | Plan |", label: null, sortColumn: 1 },
  // Docs are living documents, so the most recently updated come first.
  doc: { header: "| Status | Kind | Updated | Doc |", label: "**Docs**", sortColumn: 2 },
} as const;

const DIVIDER = "| --- | --- | --- | --- |";

/**
 * Writes a status badge. Its alt text is the status word, so the raw file still reads as text.
 * @param status - A plan or doc status.
 * @returns The badge as Markdown.
 * @example
 * badge("draft"); // "![draft](https://img.shields.io/badge/-draft-6E7781)"
 */
export const badge = (status: string): string =>
  `![${status}](https://img.shields.io/badge/-${status}-${BADGE_COLOURS[status] ?? "lightgrey"})`;

/**
 * Builds the index row for an entry.
 * @param type - Plan or doc.
 * @param fields - Its front matter, with at least `title`, `status` and the dates, and `kind` for a doc.
 * @param path - The entry's path from the repository root.
 * @returns The row, with a `|` in the title escaped.
 * @example
 * indexRow("doc", { title: "A", status: "current", kind: "reference", updated: "2026-01-02" }, "docs/p/a.md");
 */
export const indexRow = (type: EntryType, fields: FrontMatter, path: string): string => {
  const link = `[${(fields.title ?? "").replaceAll("|", "\\|")}](${path})`;
  const status = badge(fields.status ?? "");
  return type === "doc"
    ? `| ${status} | ${fields.kind ?? ""} | ${fields.updated ?? ""} | ${link} |`
    : `| ${status} | ${fields.created ?? ""} | ${fields.updated ?? ""} | ${link} |`;
};

/**
 * Splits a table row into its trimmed cells.
 * @param row - A row.
 * @returns The cells.
 */
const rowCells = (row: string): string[] =>
  row
    .trim()
    .replace(/^\|+|\|+$/g, "")
    .split("|")
    .map((cell) => cell.trim());

/**
 * Finds where a project's section is: its heading and the first line after it.
 * @param lines - The index file's lines.
 * @param heading - The project's heading line.
 * @returns The two line numbers, or null when the project has no heading.
 */
const sectionBounds = (lines: readonly string[], heading: string): [number, number] | null => {
  const start = lines.indexOf(heading);
  if (start === -1) {
    return null;
  }
  const next = lines.findIndex(
    (line, i) => i > start && (line.startsWith("## ") || line.startsWith("<details")),
  );
  return [start, next === -1 ? lines.length : next];
};

/**
 * Builds a table with one row in it.
 * @param type - Plan or doc.
 * @param row - The row.
 * @returns The lines, with the bold label above a docs table.
 */
const newTable = (type: EntryType, row: string): string[] => {
  const { header, label } = TABLES[type];
  return [...(label ? [label, ""] : []), header, DIVIDER, row];
};

/**
 * Collapses runs of blank lines to one outside fenced code blocks, and ends the file with one
 * newline.
 * @param lines - The lines.
 * @returns The text.
 */
const tidyBlankLines = (lines: readonly string[]): string => {
  const tidy: string[] = [];
  let inCode = false;
  for (const line of lines) {
    if (line.startsWith("```")) {
      inCode = !inCode;
    }
    if (!inCode && line === "" && tidy.at(-1) === "") {
      continue;
    }
    tidy.push(line);
  }
  return `${tidy.join("\n").replace(/\n+$/, "")}\n`;
};

/**
 * Puts a row into the table that starts at a header, above the first row that is not newer, so
 * the rows that are already there stay where they are.
 * @param lines - The index file's lines, changed in place.
 * @param headerAt - The line of the table's header.
 * @param row - The row to add.
 * @param type - Plan or doc, which decides the column the rows are ordered by.
 */
const insertInTable = (lines: string[], headerAt: number, row: string, type: EntryType): void => {
  const first = headerAt + 2;
  let last = first;
  while (last < lines.length && lines[last]?.startsWith("|")) {
    last += 1;
  }
  const column = TABLES[type].sortColumn;
  const date = rowCells(row)[column] ?? "";
  const rows = lines.slice(first, last);
  const before = rows.findIndex((existing) => (rowCells(existing)[column] ?? "") <= date);
  lines.splice(first + (before === -1 ? rows.length : before), 0, row);
};

/**
 * Adds a row to a project's table, newest first. A project seen for the first time gets its own
 * heading, placed alphabetically among the others and above the trailing details block, and a
 * project's first doc gets its docs table.
 * @param indexText - The index file.
 * @param project - The project's folder name.
 * @param row - The row, from {@link indexRow}.
 * @param type - Plan or doc.
 * @returns The new index file. Every line that was there is still there, in the same order.
 * @example
 * addIndexRow(indexText, "alpha", indexRow("plan", fields, path), "plan");
 */
export const addIndexRow = (
  indexText: string,
  project: string,
  row: string,
  type: EntryType,
): string => {
  const lines = indexText.replace(/\n+$/, "").split("\n");
  const heading = `## ${project}`;
  const bounds = sectionBounds(lines, heading);

  if (bounds) {
    const [start, end] = bounds;
    const { header } = TABLES[type];
    const headerAt = lines.findIndex((line, i) => i > start && i < end && line.trim() === header);
    if (headerAt !== -1) {
      insertInTable(lines, headerAt, row, type);
      return `${lines.join("\n")}\n`;
    }
    if (type === "plan") {
      lines.splice(start + 1, 0, "", ...newTable(type, row));
    } else {
      let at = end;
      while (at > start + 1 && lines[at - 1] === "") {
        at -= 1;
      }
      lines.splice(at, 0, "", ...newTable(type, row));
    }
    return tidyBlankLines(lines);
  }

  const section = [heading, "", ...newTable(type, row), ""];
  let at = lines.findIndex(
    (line) =>
      line.startsWith("<details") || (line.startsWith("## ") && line.slice(3).trim() > project),
  );
  at = at === -1 ? lines.length : at;
  while (at > 0 && lines[at - 1] === "") {
    at -= 1;
    lines.splice(at, 1);
  }
  lines.splice(at, 0, "", ...section);
  return tidyBlankLines(lines);
};

/**
 * Finds the line of an entry's row. Rows inside a code fence are examples and are skipped.
 * @param lines - The index file's lines.
 * @param path - The entry's path.
 * @returns The line number, or -1.
 */
const findRow = (lines: readonly string[], path: string): number => {
  let inCode = false;
  return lines.findIndex((line) => {
    if (line.startsWith("```")) {
      inCode = !inCode;
    }
    return !inCode && line.startsWith("|") && line.includes(`](${path})`);
  });
};

/**
 * Replaces an entry's row after an edit. A plan's row stays where it is, because plans are
 * ordered by the date they were created. A doc's row moves, because docs are ordered by the date
 * they were last updated.
 * @param indexText - The index file.
 * @param path - The entry's path.
 * @param row - The new row, from {@link indexRow}.
 * @param type - Plan or doc.
 * @returns The new index file, or null when the index has no row for the entry.
 * @example
 * replaceIndexRow(indexText, "plans/alpha/2026-01-01-a.md", row, "plan");
 */
export const replaceIndexRow = (
  indexText: string,
  path: string,
  row: string,
  type: EntryType,
): string | null => {
  const lines = indexText.replace(/\n+$/, "").split("\n");
  const at = findRow(lines, path);
  if (at === -1) {
    return null;
  }
  if (type === "plan") {
    lines[at] = row;
    return `${lines.join("\n")}\n`;
  }
  lines.splice(at, 1);
  return addIndexRow(lines.join("\n"), path.split("/")[1] ?? "", row, type);
};

/**
 * Marks an entry's row as replaced by another: a new badge and a new updated date, and nothing
 * else on the row changes.
 * @param indexText - The index file.
 * @param path - The path of the entry that was replaced.
 * @param status - Its new status, abandoned for a plan or archived for a doc.
 * @param date - The date to show as updated, as `YYYY-MM-DD`.
 * @returns The new index file, or null when the index has no row for the entry.
 * @example
 * retireIndexRow(indexText, "docs/alpha/old.md", "archived", "2026-01-02");
 */
export const retireIndexRow = (
  indexText: string,
  path: string,
  status: string,
  date: string,
): string | null => {
  const lines = indexText.split("\n");
  const at = findRow(lines, path);
  if (at === -1) {
    return null;
  }
  const cells = (lines[at] ?? "")
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|");
  cells[0] = ` ${badge(status)} `;
  // Both tables keep the updated date in the third column.
  cells[2] = ` ${date} `;
  lines[at] = `|${cells.join("|")}|`;
  return lines.join("\n");
};

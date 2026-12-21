/**
 * @file Compares two versions of a file line by line. It runs on the server over text that has
 * already been read, so it asks GitHub for nothing, and it gives up on input too large to compare
 * in reasonable time and memory instead of spending either on a file that someone else wrote.
 */

/** One line of the comparison. */
export type DiffLine = {
  /** Whether the line is in both versions, only in the new one, or only in the old one. */
  type: "same" | "add" | "remove";
  /** The line, without its line break. */
  text: string;
  /** The line's number in the old version, or null when it is not there. */
  oldNo: number | null;
  /** The line's number in the new version, or null when it is not there. */
  newNo: number | null;
};

/** A line of the comparison, or a stretch of unchanged lines that is left out. */
export type DiffRow = DiffLine | { type: "gap"; skipped: number };

/** A row of the side by side view: an old line and a new one, either of which may be missing. */
export type SplitRow =
  | { type: "gap"; skipped: number }
  | { type: "pair"; left: DiffLine | null; right: DiffLine | null };

/**
 * Lays the comparison out side by side. A run of removed lines is set beside the run of added
 * lines that follows it, so a changed line shows next to what it replaced, and any lines left over
 * are shown on their own side.
 * @param rows - The rows of the unified view.
 * @returns The rows of the side by side view, in the same order.
 * @example
 * splitRows(rows).filter((row) => row.type === "pair").length;
 */
export const splitRows = (rows: readonly DiffRow[]): SplitRow[] => {
  const out: SplitRow[] = [];
  let index = 0;
  while (index < rows.length) {
    const row = rows[index] as DiffRow;
    if (row.type === "gap") {
      out.push(row);
      index += 1;
    } else if (row.type === "same") {
      out.push({ type: "pair", left: row, right: row });
      index += 1;
    } else {
      const removed: DiffLine[] = [];
      const added: DiffLine[] = [];
      for (; index < rows.length; index += 1) {
        const next = rows[index] as DiffRow;
        if (next.type === "remove" && added.length === 0) {
          removed.push(next);
        } else if (next.type === "add") {
          added.push(next);
        } else {
          break;
        }
      }
      for (let n = 0; n < Math.max(removed.length, added.length); n += 1) {
        out.push({ type: "pair", left: removed[n] ?? null, right: added[n] ?? null });
      }
    }
  }
  return out;
};

/** The most lines either version may have. */
export const MAX_DIFF_LINES = 5000;
// The table the comparison fills has one cell for each pair of lines that differ, so this bounds
// its memory. Four million cells of four bytes is 16 MiB.
const MAX_CELLS = 4_000_000;
/** How many unchanged lines are kept around each change. */
export const CONTEXT_LINES = 3;

/**
 * Splits text into lines. A final line break does not start another line.
 * @param text - A file's text.
 * @returns The lines, without their line breaks.
 * @example
 * linesOf("a\nb\n"); // ["a", "b"]
 */
export const linesOf = (text: string): string[] => {
  if (text === "") {
    return [];
  }
  const lines = text.split(/\r\n|\n|\r/);
  if (lines[lines.length - 1] === "") {
    lines.pop();
  }
  return lines;
};

/**
 * Compares two versions of a file.
 * @param before - The older version's text.
 * @param after - The newer version's text.
 * @returns Every line of both versions in order, marked as unchanged, added or removed, or null
 * when the versions are too large to compare.
 * @example
 * diffLines("a\nb\n", "a\nc\n").map((line) => line.type); // ["same", "remove", "add"]
 */
export const diffLines = (before: string, after: string): DiffLine[] | null => {
  const a = linesOf(before);
  const b = linesOf(after);
  if (a.length > MAX_DIFF_LINES || b.length > MAX_DIFF_LINES) {
    return null;
  }
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start += 1;
  }
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const rows = endA - start;
  const cols = endB - start;
  if ((rows + 1) * (cols + 1) > MAX_CELLS) {
    return null;
  }
  // The length of the longest run the two middles share, from each pair of positions to the end.
  const width = cols + 1;
  const table = new Uint32Array((rows + 1) * width);
  for (let i = rows - 1; i >= 0; i -= 1) {
    for (let j = cols - 1; j >= 0; j -= 1) {
      table[i * width + j] =
        a[start + i] === b[start + j]
          ? (table[(i + 1) * width + j + 1] as number) + 1
          : Math.max(table[(i + 1) * width + j] as number, table[i * width + j + 1] as number);
    }
  }
  const lines: DiffLine[] = [];
  let oldNo = 0;
  let newNo = 0;
  for (const text of a.slice(0, start)) {
    oldNo += 1;
    newNo += 1;
    lines.push({ type: "same", text, oldNo, newNo });
  }
  let i = 0;
  let j = 0;
  while (i < rows || j < cols) {
    if (i < rows && j < cols && a[start + i] === b[start + j]) {
      oldNo += 1;
      newNo += 1;
      lines.push({ type: "same", text: a[start + i] as string, oldNo, newNo });
      i += 1;
      j += 1;
    } else if (
      j >= cols ||
      (i < rows && (table[(i + 1) * width + j] as number) >= (table[i * width + j + 1] as number))
    ) {
      oldNo += 1;
      lines.push({ type: "remove", text: a[start + i] as string, oldNo, newNo: null });
      i += 1;
    } else {
      newNo += 1;
      lines.push({ type: "add", text: b[start + j] as string, oldNo: null, newNo });
      j += 1;
    }
  }
  for (const text of a.slice(endA)) {
    oldNo += 1;
    newNo += 1;
    lines.push({ type: "same", text, oldNo, newNo });
  }
  return lines;
};

/**
 * Keeps only the changes and a few lines around each, replacing every longer run of unchanged
 * lines with a gap.
 * @param lines - The whole comparison, from {@link diffLines}.
 * @param context - How many unchanged lines to keep on each side of a change.
 * @returns The rows to show.
 * @example
 * withContext(diffLines(old, current)!, 3);
 */
export const withContext = (lines: readonly DiffLine[], context = CONTEXT_LINES): DiffRow[] => {
  const keep = new Array<boolean>(lines.length).fill(false);
  lines.forEach((line, index) => {
    if (line.type !== "same") {
      for (
        let near = Math.max(0, index - context);
        near <= Math.min(lines.length - 1, index + context);
        near += 1
      ) {
        keep[near] = true;
      }
    }
  });
  const rows: DiffRow[] = [];
  let skipped = 0;
  lines.forEach((line, index) => {
    if (keep[index]) {
      if (skipped > 0) {
        rows.push({ type: "gap", skipped });
        skipped = 0;
      }
      rows.push(line);
    } else {
      skipped += 1;
    }
  });
  if (skipped > 0) {
    rows.push({ type: "gap", skipped });
  }
  return rows;
};

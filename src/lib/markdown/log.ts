/**
 * @file Reads the log section of a document's Markdown into dated entries, for the log timeline.
 */

/** One bullet of a document's log. */
export type LogEntry = {
  /** The entry's date as `YYYY-MM-DD`, or null when the bullet does not start with one. */
  date: string | null;
  /** The entry's text as Markdown, without its date, so it can go through the sanitising renderer. */
  body: string;
};

const HEADING = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const BULLET = /^[-*+][ \t]+(.*)$/;
const DATED = /^(\d{4})-(\d{2})-(\d{2})[ \t]*:[ \t]*(.*)$/s;

/**
 * Tells whether a year, month and day make a real calendar date.
 * @param year - The year.
 * @param month - The month, from 1.
 * @param day - The day of the month, from 1.
 * @returns True for a date that exists.
 * @example
 * isRealDate(2026, 2, 30); // false
 */
const isRealDate = (year: number, month: number, day: number): boolean => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
};

/**
 * Splits a bullet's text into its date and the rest. Text that does not start with a real ISO date
 * is kept whole as an undated entry, so nothing is lost.
 * @param text - The bullet's text, with its marker removed.
 * @returns The entry.
 * @example
 * entryOf("2026-12-12: created"); // { date: "2026-12-12", body: "created" }
 */
const entryOf = (text: string): LogEntry => {
  const match = DATED.exec(text);
  const [, year, month, day, rest] = match ?? [];
  if (year && month && day && rest !== undefined && isRealDate(+year, +month, +day)) {
    return { date: `${year}-${month}-${day}`, body: rest.trim() };
  }
  return { date: null, body: text.trim() };
};

/**
 * Finds the lines of the log section: those after a heading called Log, up to the next heading of
 * the same or a higher level. Headings inside fenced code do not count.
 * @param lines - The document's lines.
 * @returns The section's lines, or null when the document has no log heading.
 * @example
 * logLines(["# A", "## Log", "- x", "## B"]); // ["- x"]
 */
const logLines = (lines: string[]): string[] | null => {
  let fence: string | null = null;
  let level = 0;
  let start = -1;
  for (const [index, line] of lines.entries()) {
    const marker = FENCE.exec(line)?.[1];
    if (marker && fence === null) {
      fence = marker;
    } else if (
      marker &&
      fence !== null &&
      marker.startsWith(fence[0] ?? "") &&
      marker.length >= fence.length
    ) {
      fence = null;
    }
    const heading = fence === null && !marker ? HEADING.exec(line) : null;
    if (heading?.[1] && start === -1 && heading[2]?.toLowerCase() === "log") {
      level = heading[1].length;
      start = index + 1;
    } else if (heading?.[1] && start !== -1 && heading[1].length <= level) {
      return lines.slice(start, index);
    }
  }
  return start === -1 ? null : lines.slice(start);
};

/**
 * Reads the log of a document: the top-level bullets under its Log heading, in the order they
 * appear. A bullet can run over several lines and hold a nested list; the nested lines stay in
 * its body. Text between bullets that is not part of one is ignored.
 * @param markdown - The document's Markdown, without its front matter.
 * @returns The entries, or null when the document has no log or its log has no bullets.
 * @example
 * logOf("## Log\n\n- 2026-12-12: created\n- not dated"); // [{ date: "2026-12-12", body: "created" }, { date: null, body: "not dated" }]
 */
export const logOf = (markdown: string): LogEntry[] | null => {
  const lines = logLines(markdown.split(/\r?\n/));
  if (!lines) {
    return null;
  }
  const items: string[][] = [];
  let current: string[] | null = null;
  for (const line of lines) {
    const bullet = BULLET.exec(line);
    if (bullet) {
      current = [bullet[1] ?? ""];
      items.push(current);
    } else if (current && (line.trim() === "" || /^[ \t]/.test(line))) {
      current.push(line.replace(/^ {1,2}/, ""));
    } else if (current && current.at(-1)?.trim() !== "") {
      current.push(line);
    } else {
      current = null;
    }
  }
  const entries = items.map((item) => entryOf(item.join("\n").trim()));
  return entries.length > 0 ? entries : null;
};

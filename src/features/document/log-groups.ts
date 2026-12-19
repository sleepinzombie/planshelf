/**
 * @file Arranges a document's log for the timeline: grouped by day, newest first, each entry with its tags.
 */

import { tagsOf, type LogEntryTags } from "@/lib/markdown/log-tags";
import type { LogEntry } from "@/lib/markdown/log";

/** One entry of the log with what it records. */
export type LogItem = {
  /** The entry. */
  entry: LogEntry;
  /** Its tags and, for a release, its version. */
  tags: LogEntryTags;
};

/** The entries of one day, or the ones that have no date. */
export type LogGroup = {
  /** The day as `YYYY-MM-DD`, or null for the entries that have no date. */
  date: string | null;
  /** The entries, newest first. */
  items: LogItem[];
};

/**
 * Groups a log by day with the newest day first. A log is written oldest first, so within a day
 * the entry that comes later in the file is the newer one and is listed first too. Entries with
 * no date cannot be placed in time, so they come last, in the order they were written.
 * @param entries - The log's entries, in file order.
 * @returns The groups, with the undated one last when there is one.
 * @example
 * groupLog([{ date: "2026-01-01", body: "a" }, { date: "2026-01-02", body: "b" }]).map((group) => group.date);
 * // ["2026-01-02", "2026-01-01"]
 */
export const groupLog = (entries: readonly LogEntry[]): LogGroup[] => {
  const dated = entries
    .map((entry, index) => ({ entry, index }))
    .filter((item) => item.entry.date !== null)
    .sort((a, b) => (b.entry.date ?? "").localeCompare(a.entry.date ?? "") || b.index - a.index);
  const groups: LogGroup[] = [];
  for (const { entry } of dated) {
    const item = { entry, tags: tagsOf(entry.body) };
    const last = groups.at(-1);
    if (last?.date === entry.date) {
      last.items.push(item);
    } else {
      groups.push({ date: entry.date, items: [item] });
    }
  }
  const undated = entries.filter((entry) => entry.date === null);
  if (undated.length > 0) {
    groups.push({
      date: null,
      items: undated.map((entry) => ({ entry, tags: tagsOf(entry.body) })),
    });
  }
  return groups;
};

/**
 * Picks the newest entries of a log, for a card that links to the whole of it.
 * @param entries - The log's entries, in file order.
 * @param count - How many to pick.
 * @returns The newest entries first, each with its date, as {@link groupLog} orders them.
 * @example
 * latestOf(entries, 5).map((item) => item.date);
 */
export const latestOf = (
  entries: readonly LogEntry[],
  count: number,
): (LogItem & { date: string | null })[] =>
  groupLog(entries)
    .flatMap((group) => group.items.map((item) => ({ ...item, date: group.date })))
    .slice(0, count);

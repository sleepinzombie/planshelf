/**
 * @file Works out the recent activity across the repository: the newest dated entries of every
 * plan's and doc's log, with the document each came from.
 */

import type { Entry } from "@/lib/catalog/entries";
import { datedLogOf } from "@/lib/markdown/dated-log";
import { tagsOf, type LogEntryTags } from "@/lib/markdown/log-tags";

/** One dated log entry and where it came from. */
export type ActivityItem = {
  /** The entry's date as `YYYY-MM-DD`. */
  date: string;
  /** The entry's text as Markdown. */
  body: string;
  /** What the entry records. */
  tags: LogEntryTags;
  /** The plan or doc whose log it is in. */
  entry: Entry;
};

/**
 * Picks the newest dated log entries across documents. Entries with no date cannot be placed in
 * time and are left out. A log is written oldest first, so of two entries on one day in one
 * document the later one is newer, and between documents the order is the path's, which only has
 * to be the same every time.
 * @param documents - The plans and docs, each with its whole file.
 * @param count - How many entries to pick.
 * @returns The newest entries first.
 * @example
 * activityOf([{ entry, text }], 10).map((item) => item.date);
 */
export const activityOf = (
  documents: readonly { entry: Entry; text: string }[],
  count: number,
): ActivityItem[] =>
  documents
    .flatMap(({ entry, text }) =>
      (datedLogOf(text) ?? []).flatMap((logEntry, index) =>
        logEntry.date === null
          ? []
          : [
              {
                date: logEntry.date,
                body: logEntry.body,
                tags: tagsOf(logEntry.body),
                entry,
                index,
              },
            ],
      ),
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        a.entry.path.localeCompare(b.entry.path) ||
        b.index - a.index,
    )
    .slice(0, count)
    .map(({ date, body, tags, entry }) => ({ date, body, tags, entry }));

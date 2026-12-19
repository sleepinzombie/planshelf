/**
 * @file Reads the log of a whole file, front matter included, for the pages that show it.
 */

import { stripFrontMatter } from "@/lib/catalog/front-matter";
import { logOf, type LogEntry } from "@/lib/markdown/log";

/**
 * Reads the log of a file, but only when it has at least one dated entry, because a log of
 * undated notes has no timeline to show and the page keeps rendering it as a plain list.
 * @param text - The whole file, front matter included.
 * @returns The log's entries, undated ones included, or null when there is no dated entry.
 * @example
 * datedLogOf("# A\n\n## Log\n\n- 2026-01-01: created"); // [{ date: "2026-01-01", body: "created" }]
 */
export const datedLogOf = (text: string): LogEntry[] | null => {
  const entries = logOf(stripFrontMatter(text));
  return entries?.some((entry) => entry.date !== null) ? entries : null;
};

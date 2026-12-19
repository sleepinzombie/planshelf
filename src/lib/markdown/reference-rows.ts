/**
 * @file Joins the references a document mentions with what its log says about them: the first and
 * last date each appears under and whether an entry says it merged.
 */

import type { LogEntry } from "./log";
import { tagsOf } from "./log-tags";
import type { MentionedReference } from "./reference-list";
import { findReferences, referenceKey, type Reference } from "./references";

/** One line of the list of references a document mentions. */
export type ReferenceRow = {
  /** The reference. */
  reference: Reference;
  /** How many places in the document mention it. */
  count: number;
  /** The first date of a log entry that names it, as `YYYY-MM-DD`, or null when none does. */
  first: string | null;
  /** The last date of a log entry that names it, or null when none does. */
  last: string | null;
  /** Whether a Merged entry names it and names no other reference. */
  merged: boolean;
};

const FENCED_CODE = /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1/gm;
const CODE_SPAN = /(`+)[\s\S]*?\1/g;
const LINK = /!?\[[^\]]*\]\([^)]*\)|https?:\/\/\S+/g;

/**
 * Removes what the linker leaves alone, so the dates agree with the links: code and links.
 * @param body - A log entry's Markdown.
 * @returns The text that can hold a reference.
 */
const proseOf = (body: string): string =>
  body.replace(FENCED_CODE, " ").replace(CODE_SPAN, " ").replace(LINK, " ");

/**
 * Builds the rows of the list. An entry that names two references cannot say which one it is
 * about, so it only gives them dates and never a Merged marker.
 * @param mentioned - The references the document mentions, in the order to list them.
 * @param log - The log's entries, or null when the document has none to read.
 * @param repos - The repositories the document lists, which say what a bare number means.
 * @returns One row for each mentioned reference.
 * @example
 * rowsOf(referencesOf(tree), datedLogOf(text), context.repos);
 */
export const rowsOf = (
  mentioned: readonly MentionedReference[],
  log: readonly LogEntry[] | null,
  repos: readonly string[],
): ReferenceRow[] => {
  const rows = new Map<string, ReferenceRow>(
    mentioned.map(({ reference, count }) => [
      referenceKey(reference),
      { reference, count, first: null, last: null, merged: false },
    ]),
  );
  for (const { date, body } of log ?? []) {
    if (date === null) {
      continue;
    }
    const keys = new Set(
      findReferences(proseOf(body), repos).map((match) => referenceKey(match.reference)),
    );
    const merged = keys.size === 1 && tagsOf(body).tags.includes("merged");
    for (const row of keys.size > 0 ? [...keys].flatMap((key) => rows.get(key) ?? []) : []) {
      row.first = row.first === null || date < row.first ? date : row.first;
      row.last = row.last === null || date > row.last ? date : row.last;
      row.merged ||= merged;
    }
  }
  return [...rows.values()];
};

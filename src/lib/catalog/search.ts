/**
 * @file Searches the titles, summaries and text of the plans and docs. It reads the files through the
 * snapshot, which keeps each blob in memory, so after the catalog is built a search reads from
 * memory and asks GitHub for nothing.
 *
 * A search is every word, in any order, in the title, the path, the summary or the text of a file,
 * ignoring case. A query is untrusted: it is cut to a sensible size, its words are matched as plain text and
 * never as an expression, and the number of words and of results is capped.
 */

import type { Snapshot } from "@/lib/github/reader/types";

import { readAll } from "./catalog";
import type { Entry } from "./entries";
import { stripFrontMatter } from "./front-matter";

/** A piece of text, and whether it is one of the words that were searched for. */
export type Segment = {
  /** The text. */
  text: string;
  /** Whether it matched a word of the query. */
  hit: boolean;
};

/** One file that matched. */
export type SearchResult = {
  /** The plan or doc. */
  entry: Entry;
  /** The entry's title, split so the matched words can be marked. */
  title: Segment[];
  /**
   * A short piece of the text around the first match. When no word is in the text, the entry's
   * summary instead, so a result still says what it is. Null when it has neither.
   */
  snippet: Segment[] | null;
  /** How well it matched. Higher is better. */
  score: number;
};

/** The longest query that is read, in characters. */
export const MAX_QUERY_LENGTH = 100;
/** The most words of a query that are used. */
export const MAX_TERMS = 8;
/** The most results returned. */
export const MAX_RESULTS = 50;

const SNIPPET_BEFORE = 60;
const SNIPPET_AFTER = 140;

/**
 * Makes text safe to put inside a regular expression as plain characters.
 * @param text - Any text.
 * @returns The text with every character that has a meaning in an expression escaped.
 */
const escapeForRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");

/**
 * Splits a query into the words to look for.
 * @param raw - The query as typed.
 * @returns The distinct words, longest first so a long word is marked before a short one inside it,
 * at most {@link MAX_TERMS} of them. Empty when the query holds no word.
 * @example
 * parseQuery("  Deploy   cloud run "); // ["deploy", "cloud", "run"]
 */
export const parseQuery = (raw: string): string[] =>
  [
    ...new Set(
      raw
        .slice(0, MAX_QUERY_LENGTH)
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word !== ""),
    ),
  ]
    .slice(0, MAX_TERMS)
    .sort((a, b) => b.length - a.length);

/**
 * Builds the expression that finds any of the words.
 * @param terms - The words, from {@link parseQuery}.
 * @returns A global, case-insensitive expression.
 */
const anyOf = (terms: readonly string[]): RegExp =>
  new RegExp(terms.map(escapeForRegExp).join("|"), "giu");

/**
 * Splits text at the words of the query.
 * @param text - The text.
 * @param pattern - The expression from {@link anyOf}.
 * @returns The pieces in order, joined they are the text again.
 */
const segmentsOf = (text: string, pattern: RegExp): Segment[] => {
  const segments: Segment[] = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > end) {
      segments.push({ text: text.slice(end, match.index), hit: false });
    }
    segments.push({ text: match[0], hit: true });
    end = match.index + match[0].length;
  }
  if (end < text.length) {
    segments.push({ text: text.slice(end), hit: false });
  }
  return segments;
};

/**
 * Splits text at the words that were searched for, for showing them marked.
 * @param text - The text.
 * @param terms - The words, from {@link parseQuery}.
 * @returns The pieces in order. The whole text, unmarked, when there are no words.
 * @example
 * markWords("Retry policy", ["retry"]); // [{ text: "Retry", hit: true }, { text: " policy", hit: false }]
 */
export const markWords = (text: string, terms: readonly string[]): Segment[] =>
  terms.length === 0 ? [{ text, hit: false }] : segmentsOf(text, anyOf(terms));

/**
 * Cuts a short piece out of a text around its first match.
 * @param body - The text of a file, without its front matter.
 * @param pattern - The expression from {@link anyOf}.
 * @returns The piece with its words marked, or null when no word is in the text.
 */
const snippetOf = (body: string, pattern: RegExp): Segment[] | null => {
  const first = body.search(pattern);
  if (first < 0) {
    return null;
  }
  const start = Math.max(0, first - SNIPPET_BEFORE);
  const end = Math.min(body.length, first + SNIPPET_AFTER);
  const piece = body.slice(start, end).replace(/\s+/g, " ").trim();
  return segmentsOf(`${start > 0 ? "…" : ""}${piece}${end < body.length ? "…" : ""}`, pattern);
};

/**
 * Counts how often any of the words occurs in a text.
 * @param text - The text.
 * @param pattern - The expression from {@link anyOf}.
 * @returns The number of matches.
 */
const countIn = (text: string, pattern: RegExp): number => [...text.matchAll(pattern)].length;

/**
 * Searches every plan and doc.
 * @param snapshot - A snapshot opened with the current user's token.
 * @param entries - The entries to search, from the catalog.
 * @param terms - The words from {@link parseQuery}.
 * @returns The files that contain every word, best match first and at most {@link MAX_RESULTS}.
 * Empty when there are no words.
 * @throws {GitHubError} When a file cannot be read.
 * @example
 * const results = await searchEntries(snapshot, catalog.entries, parseQuery("deploy"));
 */
export const searchEntries = async (
  snapshot: Snapshot,
  entries: readonly Entry[],
  terms: readonly string[],
): Promise<SearchResult[]> => {
  if (terms.length === 0) {
    return [];
  }
  const byPath = new Map(entries.map((entry) => [entry.path, entry]));
  const files = snapshot.entries.filter((file) => byPath.has(file.path));
  const texts = await readAll(snapshot, files);
  const pattern = anyOf(terms);
  const wordPatterns = terms.map((term) => new RegExp(escapeForRegExp(term), "iu"));
  const results: SearchResult[] = [];
  for (const { path, text } of texts) {
    const entry = byPath.get(path) as Entry;
    const body = stripFrontMatter(text);
    const where = `${entry.title}\n${path}\n${entry.summary}\n${body}`;
    if (!wordPatterns.every((word) => word.test(where))) {
      continue;
    }
    const inTitle = countIn(entry.title, pattern);
    const inPath = countIn(path, pattern);
    const inSummary = Math.min(countIn(entry.summary, pattern), 2);
    const inBody = Math.min(countIn(body, pattern), 5);
    results.push({
      entry,
      title: segmentsOf(entry.title, pattern),
      snippet:
        snippetOf(body, pattern) ?? (entry.summary ? segmentsOf(entry.summary, pattern) : null),
      score: Math.min(inTitle, 3) * 10 + Math.min(inPath, 3) * 3 + inSummary * 5 + inBody,
    });
  }
  return results
    .sort((a, b) => b.score - a.score || a.entry.path.localeCompare(b.entry.path))
    .slice(0, MAX_RESULTS);
};

/**
 * @file The search page's content: the search form and the files that matched, each with the
 * words that were found marked. Marks are built from the text the search split, as elements, never
 * as HTML.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { hasKnownStatus } from "@/lib/plans/filters";
import { viewHref } from "@/lib/plans/routes";
import { MAX_QUERY_LENGTH, MAX_RESULTS, type SearchResult, type Segment } from "@/lib/plans/search";

import { StatusBadge } from "./status-badge";

/**
 * Renders text with the words that matched marked.
 * @param props - The component's props.
 * @param props.segments - The text, split at the matches.
 * @returns The text, with each match in a `mark` element.
 */
const Marked = ({ segments }: { segments: readonly Segment[] }): ReactElement => (
  <>
    {segments.map((segment, index) =>
      segment.hit ? (
        <mark key={index} className="bg-yellow-200 text-inherit dark:bg-yellow-700/60">
          {segment.text}
        </mark>
      ) : (
        <span key={index}>{segment.text}</span>
      ),
    )}
  </>
);

/**
 * Renders the search form and its results.
 * @param props - The component's props.
 * @param props.query - The query as typed, which fills the field.
 * @param props.results - The files that matched, or null when nothing was searched for.
 * @returns The page content.
 * @example
 * <SearchResults query="deploy" results={await searchEntries(snapshot, entries, parseQuery("deploy"))} />
 */
export const SearchResults = ({
  query,
  results,
}: {
  query: string;
  results: readonly SearchResult[] | null;
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <h1 className="text-2xl font-semibold tracking-tight">Search</h1>

    <form method="get" action="/search" role="search" className="flex gap-2">
      <input
        type="search"
        name="q"
        defaultValue={query}
        maxLength={MAX_QUERY_LENGTH}
        aria-label="Search titles and content"
        placeholder="Search titles and content"
        className="w-full max-w-xl rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-base sm:py-1.5 sm:text-sm dark:border-zinc-700"
      />
      <button type="submit" className="rounded-md border px-4 py-2 text-sm sm:py-1.5">
        Search
      </button>
    </form>

    {results === null ? (
      <p className="text-zinc-600 dark:text-zinc-400">
        Type a word to find it in the title, the path or the text of a plan or doc. Every word must
        be there, in any order.
      </p>
    ) : (
      <>
        <p className="text-sm text-zinc-600 dark:text-zinc-400" role="status">
          {results.length === 0
            ? "Nothing matches."
            : `${results.length === MAX_RESULTS ? `The first ${MAX_RESULTS}` : results.length} ${results.length === 1 ? "match" : "matches"}.`}
        </p>
        <ul className="flex flex-col gap-5">
          {results.map(({ entry, title, snippet }) => (
            <li key={entry.path} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  prefetch={false}
                  href={viewHref(entry.path)}
                  className="inline-block py-1.5 font-medium underline-offset-2 hover:underline sm:py-0"
                >
                  <Marked segments={title} />
                </Link>
                <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
              </div>
              <div className="text-xs break-all text-zinc-500">{entry.path}</div>
              {snippet && (
                <p className="text-sm break-words text-zinc-700 dark:text-zinc-300">
                  <Marked segments={snippet} />
                </p>
              )}
            </li>
          ))}
        </ul>
      </>
    )}
  </div>
);

/**
 * @file The search page's content: the search form and the files that matched, each with the
 * words that were found marked. Marks are built from the text the search split, as elements, never
 * as HTML.
 */

import { Search } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

import { hasKnownStatus } from "@/lib/catalog/statuses";
import { viewHref } from "@/lib/navigation/hrefs";
import { MAX_QUERY_LENGTH, MAX_RESULTS, type SearchResult } from "@/lib/catalog/search";

import { BUTTON_PRIMARY, CARD } from "@/components/ui/styles";
import { Icon } from "@/components/ui/icon";
import { Marked } from "@/components/ui/marked";
import { PageHeader } from "@/components/ui/page-header";
import { projectColour } from "@/components/ui/project-colours";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * The form, which is one rounded bar with the field and its button. The bar shows the focus of the field.
 * @param props - The component's props.
 * @param props.query - The query as typed, which fills the field.
 * @returns The form.
 */
const SearchForm = ({ query }: { query: string }): ReactElement => (
  <form
    method="get"
    action="/search"
    role="search"
    className="flex items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-5 shadow-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
  >
    <Icon icon={Search} className="size-4 shrink-0 text-muted" />
    <input
      type="search"
      name="q"
      defaultValue={query}
      maxLength={MAX_QUERY_LENGTH}
      aria-label="Search titles and content"
      placeholder="Search titles and content"
      className="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none!"
    />
    <button type="submit" className={BUTTON_PRIMARY}>
      Search
    </button>
  </form>
);

/**
 * Renders the search form and its results.
 * @param props - The component's props.
 * @param props.query - The query as typed, which fills the field.
 * @param props.results - The files that matched, or null when nothing was searched for.
 * @param props.projects - Every project in alphabetical order, which gives each its colour.
 * @returns The page content.
 * @example
 * <SearchResults query="deploy" results={await searchEntries(snapshot, entries, parseQuery("deploy"))} />
 */
export const SearchResults = ({
  query,
  results,
  projects = [],
}: {
  query: string;
  results: readonly SearchResult[] | null;
  projects?: readonly string[];
}): ReactElement => (
  <div className="flex flex-col gap-4">
    <PageHeader title="Search" />

    <SearchForm query={query} />

    {results === null ? (
      <p className="text-muted">
        Type a word to find it in the title, the path or the text of a plan or doc. Every word must
        be there, in any order.
      </p>
    ) : (
      <>
        <p className="text-sm text-muted" role="status">
          {results.length === 0
            ? "Nothing matches."
            : `${results.length === MAX_RESULTS ? `The first ${MAX_RESULTS}` : results.length} ${results.length === 1 ? "match" : "matches"}.`}
        </p>
        <ul className="flex flex-col gap-3">
          {results.map(({ entry, title, snippet }) => (
            <li key={entry.path} className={`${CARD} flex flex-col gap-1.5 px-5`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  prefetch={false}
                  href={viewHref(entry.path)}
                  className="inline-block py-1 font-medium hover:text-accent sm:py-0"
                >
                  <Marked segments={title} />
                </Link>
                <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
                <span className="flex items-center gap-1.5 text-xs text-muted sm:ml-auto">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${projectColour(projects.indexOf(entry.project))}`}
                  />
                  {entry.project}
                </span>
              </div>
              <div className="font-mono text-xs break-all text-muted">{entry.path}</div>
              {snippet && (
                <p className="text-sm break-words text-foreground/80">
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

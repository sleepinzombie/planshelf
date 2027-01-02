/**
 * @file The search page: finds the plans and docs whose title, path or text holds every word of
 * the query in the query string.
 */

import { RepositoryError } from "@/components/ui/repository-error";
import { SearchResults } from "@/features/search/search-results";
import { loadRepository } from "@/lib/catalog/load";
import { MAX_QUERY_LENGTH, parseQuery, searchEntries } from "@/lib/catalog/search";
import { summarise } from "@/lib/catalog/summary";

/**
 * Renders the results, or says why the repository could not be read.
 * @param props - Page props from Next.js.
 * @param props.searchParams - The query string, which holds the query as `q`.
 * @returns The page's content.
 */
const Search = async ({ searchParams }: PageProps<"/search">) => {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? (q[0] ?? "") : (q ?? "")).slice(0, MAX_QUERY_LENGTH);
  const terms = parseQuery(query);
  if (terms.length === 0) {
    return <SearchResults query={query} results={null} />;
  }
  const result = await loadRepository();
  return result.status === "ok" ? (
    <SearchResults
      query={query}
      results={await searchEntries(result.snapshot, result.catalog.entries, terms)}
      projects={summarise(result.catalog.entries).map(({ project }) => project)}
    />
  ) : (
    <RepositoryError kind={result.kind} />
  );
};

export default Search;

/**
 * @file The list of every plan and doc, narrowed by the filters in the query string.
 */

import { EntryList } from "@/components/entry-list";
import { RepositoryError } from "@/components/repository-error";
import { parseFilters } from "@/lib/plans/filters";
import { loadRepository } from "@/lib/plans/load";

/**
 * Renders the list, or says why the repository could not be read.
 * @param props - Page props from Next.js.
 * @param props.searchParams - The query string, which holds the filters.
 * @returns The page's content.
 */
const Entries = async ({ searchParams }: PageProps<"/entries">) => {
  const filters = parseFilters(await searchParams);
  const result = await loadRepository();
  return result.status === "ok" ? (
    <EntryList entries={result.catalog.entries} filters={filters} />
  ) : (
    <RepositoryError kind={result.kind} />
  );
};

export default Entries;

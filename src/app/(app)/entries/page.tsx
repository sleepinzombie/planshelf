/**
 * @file The list of every plan and doc, narrowed by the filters in the query string, with the entry it
 * names beside it.
 */

import { loadDocument, repoContextFor } from "@/features/document/load-document";
import { EntryList } from "@/features/entries/entry-list";
import { RepositoryError } from "@/components/ui/repository-error";
import { parseChosen, parseFilters } from "@/features/entries/filters";
import { EntryPreview } from "@/features/entries/preview/entry-preview";
import { getRepoConfig } from "@/lib/github/config";
import { loadRepository } from "@/lib/catalog/load";

/**
 * Renders the list, or says why the repository could not be read. An entry that does not exist, such
 * as one that was moved since its address was kept, leaves the list as it is without one.
 * @param props - Page props from Next.js.
 * @param props.searchParams - The query string, which holds the filters and the chosen entry.
 * @returns The page's content.
 */
const Entries = async ({ searchParams }: PageProps<"/entries">) => {
  const params = await searchParams;
  const result = await loadRepository();
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  const { entries } = result.catalog;
  const chosen = parseChosen(params);
  const entry = entries.find(({ path }) => path === chosen);
  const document = entry && (await loadDocument(entry.path));
  return (
    <EntryList
      entries={entries}
      filters={parseFilters(params)}
      chosen={entry?.path ?? null}
      preview={
        entry && document?.status === "ok" ? (
          <EntryPreview
            entry={entry}
            text={document.text}
            titles={document.titles}
            context={repoContextFor(document, getRepoConfig())}
          />
        ) : (
          <p className="px-6 py-7 pr-12">
            GitHub did not send this document. Try again in a moment.
          </p>
        )
      }
    />
  );
};

export default Entries;

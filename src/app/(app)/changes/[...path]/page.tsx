/**
 * @file The page that lists what changed in a plan, doc or the README since an earlier version,
 * chosen by the commit or the date in the query string.
 *
 * Each commit is only read when it is one of the commits that changed the file.
 */

import { notFound } from "next/navigation";

import { DocumentTabs } from "@/features/document/document-tabs";
import { loadTabs } from "@/features/document/load-tabs";
import { RepositoryError } from "@/components/ui/repository-error";
import { ChangesView } from "@/features/history/changes-view/changes-view";
import { loadChanges } from "@/features/history/load-history";
import { README_PATH } from "@/lib/catalog/entries";
import { parseCommitParam, parseDateParam, parseHistoryPath } from "@/lib/navigation/paths";

/**
 * Renders what changed, or a 404 when the file or the commit is not one the repository has.
 * @param props - Page props from Next.js.
 * @param props.params - The parts of the path after `/changes/`.
 * @param props.searchParams - The query string, which holds the commit as `since` or a `date`.
 * @returns The page's content.
 */
const Changes = async ({ params, searchParams }: PageProps<"/changes/[...path]">) => {
  const path = parseHistoryPath((await params).path);
  const query = await searchParams;
  const since = parseCommitParam(query.since);
  // A commit that is named but is not one is refused. A date that cannot be read is left out,
  // because it comes from a form field the reader may have left empty.
  if (path === null || (query.since !== undefined && since === null)) {
    notFound();
  }
  const date = parseDateParam(query.date);
  const result = await loadChanges(path, { since, date });
  if (result.status === "not-found") {
    notFound();
  }
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  const tabs = await loadTabs(path);
  return (
    <>
      {tabs && <DocumentTabs {...tabs} current="changes" />}
      <ChangesView
        title={path === README_PATH ? "Conventions" : (result.entry?.title ?? path)}
        entry={result.entry}
        path={path}
        commits={result.commits}
        latest={result.latest}
        since={result.since}
        beforeFirst={result.beforeFirst}
        date={since === null ? date : null}
        comparison={result.comparison}
      />
    </>
  );
};

export default Changes;

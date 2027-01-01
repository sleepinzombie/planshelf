/**
 * @file The comparison of two versions of a plan, doc or the README, from the two commits in the
 * query string.
 *
 * Each commit is only read when it is one of the commits that changed the file.
 */

import { notFound } from "next/navigation";

import { DiffView } from "@/features/history/diff-view/diff-view";
import { DocumentTabs } from "@/features/document/document-tabs";
import { loadTabs } from "@/features/document/load-tabs";
import { RepositoryError } from "@/components/ui/repository-error";
import { loadComparison } from "@/features/history/load-history";
import { README_PATH } from "@/lib/catalog/entries";
import { parseCommitParam, parseHistoryPath } from "@/lib/navigation/paths";

/**
 * Renders the comparison, or a 404 when the file or either commit is not one the repository has.
 * @param props - Page props from Next.js.
 * @param props.params - The parts of the path after `/compare/`.
 * @param props.searchParams - The query string, which holds the commits as `from` and `to`.
 * @returns The page's content.
 */
const Compare = async ({ params, searchParams }: PageProps<"/compare/[...path]">) => {
  const path = parseHistoryPath((await params).path);
  const query = await searchParams;
  const from = parseCommitParam(query.from);
  const to = parseCommitParam(query.to);
  if (path === null || from === null || to === null) {
    notFound();
  }
  const result = await loadComparison(path, from, to);
  if (result.status === "not-found") {
    notFound();
  }
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  const tabs = await loadTabs(path);
  return (
    <>
      {tabs && <DocumentTabs {...tabs} />}
      <DiffView
        title={path === README_PATH ? "Conventions" : (result.entry?.title ?? path)}
        entry={result.entry}
        path={path}
        from={result.from}
        to={result.to}
        rows={result.rows}
        added={result.added}
        removed={result.removed}
        layout={query.layout === "split" ? "split" : "unified"}
      />
    </>
  );
};

export default Compare;

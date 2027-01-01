/**
 * @file The history of one plan, doc or the README: every commit that changed it.
 *
 * The path from the address is only checked for its shape and compared with the files the
 * repository lists. It is never sent to GitHub unless it matches one of them.
 */

import { notFound } from "next/navigation";

import { HistoryList } from "@/features/history/history-list";
import { DocumentTabs } from "@/features/document/document-tabs";
import { loadTabs } from "@/features/document/load-tabs";
import { RepositoryError } from "@/components/ui/repository-error";
import { loadHistory } from "@/features/history/load-history";
import { CONVENTIONS_HREF, viewHref } from "@/lib/navigation/hrefs";
import { README_PATH } from "@/lib/catalog/entries";
import { parseHistoryPath } from "@/lib/navigation/paths";

/**
 * Renders the history, or a 404 when the repository has no such file.
 * @param props - Page props from Next.js.
 * @param props.params - The parts of the path after `/history/`.
 * @returns The page's content.
 */
const History = async ({ params }: PageProps<"/history/[...path]">) => {
  const path = parseHistoryPath((await params).path);
  if (path === null) {
    notFound();
  }
  const result = await loadHistory(path);
  if (result.status === "not-found") {
    notFound();
  }
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  const isReadme = path === README_PATH;
  const tabs = await loadTabs(path);
  return (
    <>
      {tabs && <DocumentTabs {...tabs} current="history" />}
      <HistoryList
        title={isReadme ? "Conventions" : (result.entry?.title ?? path)}
        entry={result.entry}
        path={path}
        commits={result.commits}
        currentHref={isReadme ? CONVENTIONS_HREF : viewHref(path)}
      />
    </>
  );
};

export default History;

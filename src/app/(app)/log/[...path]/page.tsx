/**
 * @file The page that shows a plan's or doc's log, at an address that mirrors its path in the
 * repository.
 *
 * Like the page that reads a document, the path from the address is only checked for its shape and
 * compared with the files the repository lists. It is never sent to GitHub.
 */

import { notFound } from "next/navigation";

import { RepositoryError } from "@/components/ui/repository-error";
import { datedLogOf } from "@/features/document/dated-log";
import { loadDocument, repoContextFor } from "@/features/document/load-document";
import { LogView } from "@/features/document/log-view";
import { getRepoConfig } from "@/lib/github/config";
import { githubFileUrl, historyHref } from "@/lib/navigation/hrefs";
import { parseViewPath } from "@/lib/navigation/paths";

/**
 * Renders the log of a document, or a 404 when the repository has no such plan or doc or the
 * document has no dated log.
 * @param props - Page props from Next.js.
 * @param props.params - The parts of the path after `/log/`.
 * @returns The page's content.
 */
const Log = async ({ params }: PageProps<"/log/[...path]">) => {
  const path = parseViewPath((await params).path);
  if (path === null) {
    notFound();
  }
  const result = await loadDocument(path);
  if (result.status === "not-found") {
    notFound();
  }
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  const entries = datedLogOf(result.text);
  if (result.entry === null || entries === null) {
    notFound();
  }
  const repo = getRepoConfig();
  return (
    <LogView
      title={result.entry.title}
      entry={result.entry}
      path={path}
      titles={result.titles}
      githubUrl={githubFileUrl(repo, result.sha, result.path)}
      context={repoContextFor(result, repo)}
      historyHref={historyHref(path)}
      entries={entries}
    />
  );
};

export default Log;

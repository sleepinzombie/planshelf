/**
 * @file The page for one plan or doc, at an address that mirrors its path in the repository.
 *
 * The path from the address is only checked for its shape and compared with the files the
 * repository lists. It is never sent to GitHub, so it cannot be used to reach anything else.
 */

import { notFound } from "next/navigation";

import { DocumentView } from "@/features/document/document-view";
import { RepositoryError } from "@/components/ui/repository-error";
import { getRepoConfig } from "@/lib/github/config";
import { referenceLookup } from "@/lib/github/reference-lookup";
import { loadDocument, repoContextFor } from "@/features/document/load-document";
import { githubFileUrl, historyHref } from "@/lib/navigation/hrefs";
import { parseViewPath } from "@/lib/navigation/paths";

/**
 * Renders a document, or a 404 when the repository has no such plan or doc.
 * @param props - Page props from Next.js.
 * @param props.params - The parts of the path after `/view/`.
 * @returns The page's content.
 */
const View = async ({ params }: PageProps<"/view/[...path]">) => {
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
  const repo = getRepoConfig();
  return (
    <DocumentView
      title={result.entry?.title ?? path}
      entry={result.entry}
      path={path}
      text={result.text}
      titles={result.titles}
      githubUrl={githubFileUrl(repo, result.sha, result.path)}
      context={repoContextFor(result, repo)}
      historyHref={historyHref(path)}
      lookup={await referenceLookup()}
    />
  );
};

export default View;

/**
 * @file The Conventions page: the repository's README, which explains how its plans and docs are
 * written and filed.
 */

import { DocumentView } from "@/features/document/document-view";
import { RepositoryError } from "@/components/ui/repository-error";
import { PAGE_TITLE } from "@/components/ui/styles";
import { getRepoConfig } from "@/lib/github/config";
import { loadDocument, repoContextFor } from "@/features/document/load-document";
import { README_PATH } from "@/lib/catalog/entries";
import { githubFileUrl, historyHref } from "@/lib/navigation/hrefs";

/**
 * Renders the README, or says why it could not be shown.
 * @returns The page's content.
 */
const Conventions = async () => {
  const result = await loadDocument(README_PATH);
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  if (result.status === "not-found") {
    return (
      <section>
        <h1 className={PAGE_TITLE}>Conventions</h1>
        <p className="mt-2 text-muted">The repository has no README.md.</p>
      </section>
    );
  }
  const repo = getRepoConfig();
  return (
    <DocumentView
      title="Conventions"
      entry={null}
      path={README_PATH}
      text={result.text}
      titles={result.titles}
      githubUrl={githubFileUrl(repo, result.sha, result.path)}
      context={repoContextFor(result, repo)}
      historyHref={historyHref(README_PATH)}
    />
  );
};

export default Conventions;

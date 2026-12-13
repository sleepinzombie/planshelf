/**
 * @file One earlier version of a plan, doc or the README, from the commit in the query string.
 *
 * The commit is only read when it is one of the commits that changed the file, so the address
 * cannot be used to read anything but the file's own versions.
 */

import { notFound } from "next/navigation";

import { DocumentView } from "@/components/document-view";
import { RepositoryError } from "@/components/repository-error";
import { VersionBanner } from "@/components/version-banner";
import { getRepoConfig } from "@/lib/github/config";
import { repoContextFor } from "@/lib/plans/document";
import { loadVersion } from "@/lib/plans/history";
import { CONVENTIONS_HREF, githubFileUrl, historyHref, viewHref } from "@/lib/plans/hrefs";
import { README_PATH } from "@/lib/plans/entries";
import { parseCommitParam, parseHistoryPath } from "@/lib/plans/paths";

/**
 * Renders the version, or a 404 when the file or the commit is not one the repository has.
 * @param props - Page props from Next.js.
 * @param props.params - The parts of the path after `/version/`.
 * @param props.searchParams - The query string, which holds the commit as `at`.
 * @returns The page's content.
 */
const Version = async ({ params, searchParams }: PageProps<"/version/[...path]">) => {
  const path = parseHistoryPath((await params).path);
  const commit = parseCommitParam((await searchParams).at);
  if (path === null || commit === null) {
    notFound();
  }
  const result = await loadVersion(path, commit);
  if (result.status === "not-found") {
    notFound();
  }
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  const repo = getRepoConfig();
  const isReadme = path === README_PATH;
  const currentHref = isReadme ? CONVENTIONS_HREF : viewHref(path);
  return (
    <DocumentView
      title={isReadme ? "Conventions" : (result.versionEntry?.title ?? path)}
      entry={result.versionEntry}
      path={path}
      text={result.text}
      titles={result.titles}
      githubUrl={githubFileUrl(repo, result.commit.sha, path)}
      context={repoContextFor(
        {
          status: "ok",
          path,
          entry: result.entry,
          text: result.text,
          sha: result.commit.sha,
          titles: result.titles,
          files: result.files,
        },
        repo,
      )}
      historyHref={historyHref(path)}
      banner={
        <VersionBanner
          path={path}
          commit={result.commit}
          current={result.commits[0] ?? result.commit}
          currentHref={currentHref}
        />
      }
    />
  );
};

export default Version;

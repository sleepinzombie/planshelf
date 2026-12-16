/**
 * @file Loads the catalog for a page: opens a snapshot of the repository as the signed-in user,
 * reads the plans and docs from it, and turns a failure of GitHub into something a page can show
 * instead of an error page that says nothing.
 *
 * Only errors from reading the repository are turned into a result. Anything else, such as the
 * redirect to sign-in or a missing environment variable, is thrown on, so it keeps its meaning.
 */

import "server-only";

import { cache } from "react";

import { isGitHubError, type GitHubErrorKind } from "@/lib/github/reader/errors";
import { type Snapshot } from "@/lib/github/reader/types";
import { openSnapshot } from "@/lib/github/repository";

import { loadCatalog, type Catalog } from "./catalog";

/** What loading the repository came to. */
export type RepositoryResult =
  | { status: "ok"; catalog: Catalog; snapshot: Snapshot }
  | { status: "error"; kind: GitHubErrorKind };

/**
 * Reads the repository as the signed-in user. Wrapped in React's `cache`, so everything that
 * renders in one request shares one read.
 * @returns The catalog, or the kind of failure GitHub reported.
 * @example
 * const result = await loadRepository();
 * if (result.status === "error") return <RepositoryError kind={result.kind} />;
 */
export const loadRepository = cache(async (): Promise<RepositoryResult> => {
  try {
    const snapshot = await openSnapshot();
    return { status: "ok", catalog: await loadCatalog(snapshot), snapshot };
  } catch (error) {
    if (isGitHubError(error)) {
      return { status: "error", kind: error.kind };
    }
    throw error;
  }
});

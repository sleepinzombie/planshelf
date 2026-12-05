/**
 * @file Loads one document for its page: the entry's fields, its text, and the commit it was read
 * at.
 *
 * Only files the repository's own listing contains can be loaded: the entries of the catalog, and
 * the README. The path that arrives from a request is compared with those paths and goes no
 * further, and the file is read through the snapshot by the blob SHA of the match. A path that
 * matches nothing is "not found" without a single file having been read.
 */

import "server-only";

import { isGitHubError, type GitHubErrorKind } from "@/lib/github/client";

import type { Entry } from "./entries";
import { loadRepository } from "./load";
import { README_PATH } from "./routes";

/** What loading a document came to. */
export type DocumentResult =
  | {
      status: "ok";
      /** The file's path from the repository root. */
      path: string;
      /** The entry's fields. Null for the README, which is not a plan or a doc. */
      entry: Entry | null;
      /** The whole file, front matter included. */
      text: string;
      /** The commit that was read. */
      sha: string;
      /** The title of every entry, by path, for linking to the ones the document mentions. */
      titles: ReadonlyMap<string, string>;
    }
  | { status: "not-found" }
  | { status: "error"; kind: GitHubErrorKind };

/**
 * Loads a document as the signed-in user.
 * @param path - A path that has already passed {@link parseViewPath}, or the README's.
 * @returns The document, `not-found` when the repository has no such entry, or the kind of
 * failure GitHub reported.
 * @example
 * const result = await loadDocument("plans/example-project/2026-01-01-a.md");
 */
export const loadDocument = async (path: string): Promise<DocumentResult> => {
  const repository = await loadRepository();
  if (repository.status === "error") {
    return repository;
  }
  const { catalog, snapshot } = repository;
  const entry = catalog.entries.find((candidate) => candidate.path === path) ?? null;
  const file = snapshot.entries.find((candidate) => candidate.path === path);
  if (!file || (entry === null && path !== README_PATH)) {
    return { status: "not-found" };
  }
  try {
    return {
      status: "ok",
      path,
      entry,
      text: await snapshot.readText(file),
      sha: snapshot.sha,
      titles: new Map(catalog.entries.map((candidate) => [candidate.path, candidate.title])),
    };
  } catch (error) {
    if (isGitHubError(error)) {
      return { status: "error", kind: error.kind };
    }
    throw error;
  }
};

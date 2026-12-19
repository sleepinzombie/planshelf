/**
 * @file What a rendered document needs to know about the repository around it, so that links and
 * images inside it can be pointed at the right place: which files exist, which of them are
 * entries the app can show, and where a file lives on GitHub.
 */

import { githubFileUrl } from "@/lib/navigation/hrefs";

/** The repository, as far as one document needs to know it. */
export type RepoContext = {
  /** The path of the document being rendered, from the repository root. Relative paths start here. */
  documentPath: string;
  /** The path of every file in the repository. */
  files: ReadonlySet<string>;
  /** The path of every plan and doc, which have pages of their own. */
  entries: ReadonlySet<string>;
  /** The repositories the document says it is about, as `owner/name`, in the order it lists them. */
  repos: readonly string[];
  /**
   * Builds the address of a file on GitHub.
   * @param path - The file's path from the repository root.
   * @returns The address.
   */
  githubUrl: (path: string) => string;
};

const REPO_NAME = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;

/**
 * Tells whether a text is safe to use as a repository's owner and name in an address. Front
 * matter is untrusted, so a value is only used when it has the shape GitHub gives names.
 * @param value - A value from a document's front matter.
 * @returns Whether it is `owner/name`, with letters, digits, dots, underscores and hyphens, and
 * neither part is `.` or `..`.
 * @example
 * isRepoName("example-owner/example-repo"); // true
 */
export const isRepoName = (value: string): boolean =>
  REPO_NAME.test(value) && value.split("/").every((part) => part !== "." && part !== "..");

/**
 * Builds the context for a document of a repository, from what was read of it. The address of a
 * file on GitHub is at the commit that was read, so it shows what the page shows.
 * @param input - What the context is made of.
 * @param input.path - The document's path from the repository root.
 * @param input.files - The path of every file in the repository.
 * @param input.entries - The path of every plan and doc.
 * @param input.repos - The repositories the document lists in its front matter. Values that are
 * not `owner/name` are dropped.
 * @param input.sha - The commit that was read.
 * @param input.repo - The repository's owner and name.
 * @param input.repo.owner - The account that owns the repository.
 * @param input.repo.name - The repository's name.
 * @returns The context.
 * @example
 * const context = repoContextOf({ path, files, entries, repos, sha, repo: getRepoConfig() });
 */
export const repoContextOf = (input: {
  path: string;
  files: ReadonlySet<string>;
  entries: ReadonlySet<string>;
  repos: readonly string[];
  sha: string;
  repo: { owner: string; name: string };
}): RepoContext => {
  /**
   * Where a file is on GitHub, at the commit that was read.
   * @param path - The file's path from the repository root.
   * @returns The address.
   */
  const githubUrl = (path: string): string => githubFileUrl(input.repo, input.sha, path);
  return {
    documentPath: input.path,
    files: input.files,
    entries: input.entries,
    repos: input.repos.filter(isRepoName),
    githubUrl,
  };
};

/**
 * Gives no address, because there is no repository for a file to be in.
 * @returns An empty text.
 */
const noAddress = (): string => "";

/**
 * A repository with nothing in it, for rendering text that has no repository around it. Every
 * relative link and image in it points at nothing, so none of them goes anywhere.
 */
export const NO_REPO: RepoContext = {
  documentPath: "",
  files: new Set(),
  entries: new Set(),
  repos: [],
  githubUrl: noAddress,
};

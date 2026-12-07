/**
 * @file What a rendered document needs to know about the repository around it, so that links and
 * images inside it can be pointed at the right place: which files exist, which of them are
 * entries the app can show, and where a file lives on GitHub.
 */

/** The repository, as far as one document needs to know it. */
export type RepoContext = {
  /** The path of the document being rendered, from the repository root. Relative paths start here. */
  documentPath: string;
  /** The path of every file in the repository. */
  files: ReadonlySet<string>;
  /** The path of every plan and doc, which have pages of their own. */
  entries: ReadonlySet<string>;
  /**
   * Builds the address of a file on GitHub.
   * @param path - The file's path from the repository root.
   * @returns The address.
   */
  githubUrl: (path: string) => string;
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
  githubUrl: noAddress,
};

/**
 * @file Reads which repository Planshelf shows. The owner and the name come only from the
 * environment, so they never appear in the code, the tests or the commit history. A missing or
 * malformed value throws an error that names the variable but never repeats its value.
 */

import "server-only";

/** The repository Planshelf reads. */
export type RepoConfig = {
  /** The account that owns the repository. */
  owner: string;
  /** The repository's name. */
  name: string;
};

/** Environment variables by name, as in `process.env`. */
type Env = Record<string, string | undefined>;

// GitHub account names are letters, digits and single hyphens, up to 39 characters.
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
// Repository names are letters, digits, dots, underscores and hyphens, up to 100 characters.
const NAME = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Tells whether a repository's owner and name are ones that can safely go into a request path.
 * The write path checks the repository it is given again, so a value that did not come from
 * {@link getRepoConfig} cannot change where a request goes.
 * @param repo - The repository to check.
 * @returns Whether the owner and the name are valid.
 * @example
 * isValidRepo({ owner: "example-owner", name: "example-plans" }); // true
 * isValidRepo({ owner: "example-owner", name: "../other" }); // false
 */
export const isValidRepo = (repo: RepoConfig): boolean =>
  OWNER.test(repo.owner) && NAME.test(repo.name) && repo.name !== "." && repo.name !== "..";

/**
 * Reads and checks the repository's owner and name. Both end up in request paths, so anything
 * that could change the path, such as a slash, a dot-only name or whitespace, is refused.
 * @param env - Environment to read. Defaults to `process.env`.
 * @returns The checked owner and name.
 * @example
 * getRepoConfig({ PLANS_REPO_OWNER: "example-owner", PLANS_REPO_NAME: "example-plans" });
 * // { owner: "example-owner", name: "example-plans" }
 */
export const getRepoConfig = (env: Env = process.env): RepoConfig => {
  const owner = env.PLANS_REPO_OWNER?.trim();
  const name = env.PLANS_REPO_NAME?.trim();
  if (!owner) {
    throw new Error("PLANS_REPO_OWNER is not set.");
  }
  if (!name) {
    throw new Error("PLANS_REPO_NAME is not set.");
  }
  if (!OWNER.test(owner)) {
    throw new Error("PLANS_REPO_OWNER is not a valid GitHub account name.");
  }
  if (!NAME.test(name) || name === "." || name === "..") {
    throw new Error("PLANS_REPO_NAME is not a valid GitHub repository name.");
  }
  return { owner, name };
};

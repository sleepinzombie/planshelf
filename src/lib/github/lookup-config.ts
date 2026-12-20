/**
 * @file Reads the deployment switch for pull request and issue lookups: the repositories whose
 * pull requests and issues the app may ask GitHub about. The list comes only from the environment,
 * so no repository name appears in the code, the tests or the commit history. Unset or empty means
 * the feature is unavailable. A malformed list throws an error that names the variable but never
 * repeats what it holds.
 */

import "server-only";

import { logFailure } from "@/lib/github/api";
import { isRepoName } from "@/lib/markdown/context";

/** The environment variable that holds the list. */
export const LOOKUP_VARIABLE = "LOOKUP_REPOSITORIES";

/** Environment variables by name, as in `process.env`. */
type Env = Record<string, string | undefined>;

/**
 * Reads and checks the repositories that may be looked up. Each is checked like a repository in a
 * document's front matter, because it ends up in a GraphQL request.
 * @param env - Environment to read. Defaults to `process.env`.
 * @returns The repositories as `owner/name`, without repeats, or an empty list when the feature is
 * not available on this deployment.
 * @example
 * getLookupRepositories({ LOOKUP_REPOSITORIES: "example-owner/one, example-owner/two" });
 * // ["example-owner/one", "example-owner/two"]
 */
export const getLookupRepositories = (env: Env = process.env): readonly string[] => {
  const parts = (env[LOOKUP_VARIABLE] ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "");
  if (!parts.every(isRepoName)) {
    throw new Error(
      `${LOOKUP_VARIABLE} must list repositories as owner/name, separated by commas.`,
    );
  }
  return [...new Set(parts)];
};

/**
 * Tells whether this deployment allows lookups at all. A malformed list counts as not available,
 * so a configuration mistake hides the feature and is logged, and never breaks a page.
 * @param env - Environment to read. Defaults to `process.env`.
 * @returns Whether at least one repository may be looked up.
 * @example
 * isLookupAvailable({ LOOKUP_REPOSITORIES: "example-owner/example-repo" }); // true
 * isLookupAvailable({}); // false
 */
export const isLookupAvailable = (env: Env = process.env): boolean => {
  try {
    return getLookupRepositories(env).length > 0;
  } catch {
    logFailure("Lookup", `reading ${LOOKUP_VARIABLE}`);
    return false;
  }
};

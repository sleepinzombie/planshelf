/**
 * @file What every call to the GitHub API shares: where it lives, which version of it Planshelf
 * speaks, how requests identify themselves, how long one may take, and how a failure is logged.
 */

/** The base URL of the GitHub REST API. */
export const API_BASE = "https://api.github.com";

/** The REST API version sent with every request, so GitHub's later changes do not alter replies. */
export const API_VERSION = "2026-03-10";

/** GitHub refuses API requests that carry no `User-Agent`. */
export const USER_AGENT = "Planshelf";

/** How long one request to GitHub may take, in milliseconds, before it is given up on. */
export const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Logs a failed GitHub call without anything secret in it.
 * @param area - What was being done, which starts the log line, such as `Sign-in`.
 * @param step - Which call failed.
 * @param detail - An HTTP status or GitHub error code, if there is one.
 * @example
 * logFailure("Sign-in", "reading the user", 401); // Sign-in: reading the user failed (401).
 */
export const logFailure = (area: string, step: string, detail?: string | number): void => {
  console.error(`${area}: ${step} failed${detail === undefined ? "" : ` (${detail})`}.`);
};

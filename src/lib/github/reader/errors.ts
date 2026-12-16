/**
 * @file The errors from reading the repository, in terms a page can act on, and how a response
 * that went wrong becomes one. Failures are logged with a fixed message and an HTTP status at
 * most. Tokens, repository names, paths and response bodies are never logged.
 */

import "server-only";

import { logFailure } from "@/lib/github/api";

/** Why a call to GitHub failed, in terms a page can act on. */
export type GitHubErrorKind =
  /** GitHub did not accept the token (401): the user has to sign in again. */
  | "unauthorized"
  /** The token is not allowed to do this (403 that is not a rate limit). */
  | "forbidden"
  /** The repository does not exist or the user cannot see it (404). */
  | "not-found"
  /** GitHub's rate limit is used up (429, or 403 with none left). */
  | "rate-limited"
  /** GitHub could not be reached, timed out or failed (5xx), or answered something unexpected. */
  | "unavailable"
  /** The answer is not usable: a malformed reply, a truncated tree, or a file that is too large. */
  | "invalid";

/** An error from reading the repository. Its message is safe to log and never holds a secret. */
export type GitHubError = Error & {
  /** What went wrong, for deciding what to show. */
  readonly kind: GitHubErrorKind;
};

/**
 * Creates an error from reading the repository.
 * @param kind - What went wrong.
 * @param message - A fixed description with no secrets in it.
 * @returns The error.
 */
export const githubError = (kind: GitHubErrorKind, message: string): GitHubError =>
  Object.assign(new Error(message), { name: "GitHubError", kind });

/**
 * Tells whether something thrown is an error from reading the repository.
 * @param error - Anything that was thrown.
 * @returns Whether it is a {@link GitHubError}.
 * @example
 * try {
 *   await openSnapshot();
 * } catch (error) {
 *   if (isGitHubError(error) && error.kind === "unauthorized") redirect("/auth/login");
 * }
 */
export const isGitHubError = (error: unknown): error is GitHubError =>
  error instanceof Error && error.name === "GitHubError" && "kind" in error;

/**
 * Turns an unsuccessful response into the error a page can act on.
 * @param response - The response GitHub sent.
 * @param step - Which call it answered, for the log.
 * @returns The error to throw.
 */
export const errorFor = (response: Response, step: string): GitHubError => {
  const { status } = response;
  logFailure("Repository", step, status);
  if (status === 401) {
    return githubError("unauthorized", "GitHub did not accept the token.");
  }
  if (status === 429 || (status === 403 && response.headers.get("x-ratelimit-remaining") === "0")) {
    return githubError("rate-limited", "GitHub's rate limit is used up.");
  }
  if (status === 403) {
    return githubError("forbidden", "GitHub does not allow this request.");
  }
  if (status === 404) {
    return githubError("not-found", "The repository was not found, or is not visible.");
  }
  return githubError("unavailable", "GitHub could not answer the request.");
};

/**
 * Builds a failure for a reply that arrived but cannot be used.
 * @param step - Which call it answered, for the log.
 * @param message - A fixed description with no content from the reply in it.
 * @returns The error to throw.
 */
export const invalid = (step: string, message: string): GitHubError => {
  logFailure("Repository", step);
  return githubError("invalid", message);
};

/**
 * @file The errors from writing to the repository, in terms a page can act on, and how a response
 * that went wrong becomes one. They are separate from the errors of reading, so the pages that only
 * read have nothing new to handle. Failures are logged with a fixed message and an HTTP status at
 * most. Tokens, repository names, paths, file text and response bodies are never logged.
 */

import "server-only";

import { logFailure } from "@/lib/github/api";

/** Why a write failed, in terms a page can act on. */
export type WriteErrorKind =
  /** GitHub did not accept the token (401): the user has to sign in again, and the text is kept. */
  | "unauthorized"
  /** The token may not write here (403 that is not a rate limit): the app's permission is missing. */
  | "forbidden"
  /** The repository or the branch was not found. */
  | "not-found"
  /** GitHub's rate limit is used up. */
  | "rate-limited"
  /** The branch moved since the editor loaded it, so nothing was written. */
  | "conflict"
  /** GitHub could not be reached, timed out or failed. */
  | "unavailable"
  /** GitHub answered something unusable, or refused what was sent. */
  | "invalid"
  /** The request was not allowed and nothing was sent: a path or a value outside the rules. */
  | "refused";

/** An error from writing. Its message is safe to log and never holds a secret. */
export type WriteError = Error & {
  /** What went wrong, for deciding what to show. */
  readonly kind: WriteErrorKind;
};

/**
 * Creates an error from writing.
 * @param kind - What went wrong.
 * @param message - A fixed description with no secrets in it.
 * @returns The error.
 */
export const writeError = (kind: WriteErrorKind, message: string): WriteError =>
  Object.assign(new Error(message), { name: "WriteError", kind });

/**
 * Tells whether something thrown is an error from writing.
 * @param error - Anything that was thrown.
 * @returns Whether it is a {@link WriteError}.
 * @example
 * try {
 *   await writer.commit(token, request);
 * } catch (error) {
 *   if (isWriteError(error) && error.kind === "conflict") showConflict();
 * }
 */
export const isWriteError = (error: unknown): error is WriteError =>
  error instanceof Error && error.name === "WriteError" && "kind" in error;

/**
 * Turns an unsuccessful response into the error a page can act on.
 * @param response - The response GitHub sent.
 * @param step - Which call it answered, for the log.
 * @param missing - What a 404 means for this call. A call that reads the repository says
 * `not-found`. A call that writes says `forbidden`, because GitHub answers a write that the token
 * may not make with a 404 when the repository is private.
 * @param conflictOn422 - Whether a 422 means the branch moved, which is the case when the branch's
 * reference is updated without force.
 * @returns The error to throw.
 */
export const writeErrorFor = (
  response: Response,
  step: string,
  missing: "not-found" | "forbidden",
  conflictOn422 = false,
): WriteError => {
  const { status } = response;
  logFailure("Write", step, status);
  if (status === 401) {
    return writeError("unauthorized", "GitHub did not accept the token.");
  }
  const limited =
    status === 429 ||
    (status === 403 &&
      (response.headers.get("x-ratelimit-remaining") === "0" ||
        response.headers.has("retry-after")));
  if (limited) {
    return writeError("rate-limited", "GitHub's rate limit is used up.");
  }
  if (status === 403) {
    return writeError("forbidden", "The token is not allowed to write to the repository.");
  }
  if (status === 404) {
    return missing === "forbidden"
      ? writeError("forbidden", "The token is not allowed to write to the repository.")
      : writeError("not-found", "The repository was not found, or is not visible.");
  }
  if (status === 409 || (status === 422 && conflictOn422)) {
    return writeError("conflict", "The branch moved while the change was being saved.");
  }
  if (status === 422) {
    return writeError("invalid", "GitHub refused what was sent.");
  }
  return writeError("unavailable", "GitHub could not answer the request.");
};

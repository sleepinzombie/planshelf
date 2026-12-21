/**
 * @file Sends a request that changes something to the GitHub API with the signed-in user's token,
 * and reads its answer. The reader's helper only fetches, so writing has its own, with the same
 * headers, the same timeout and no caching.
 */

import "server-only";

import {
  API_BASE,
  API_VERSION,
  REQUEST_TIMEOUT_MS,
  USER_AGENT,
  logFailure,
} from "@/lib/github/api";

import { writeError } from "./errors";

/** Sends one request to GitHub and answers with the response, whatever its status. */
export type Send = (
  token: string,
  method: "GET" | "POST" | "PATCH",
  path: string,
  step: string,
  body?: unknown,
) => Promise<Response>;

/**
 * Creates the function that sends requests.
 * @param fetchImpl - The `fetch` to use.
 * @returns The function.
 */
export const createSend =
  (fetchImpl: typeof fetch): Send =>
  async (token, method, path, step, body) => {
    try {
      return await fetchImpl(`${API_BASE}${path}`, {
        method,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "User-Agent": USER_AGENT,
          "X-GitHub-Api-Version": API_VERSION,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      logFailure("Write", step);
      throw writeError("unavailable", "GitHub could not be reached.");
    }
  };

/**
 * Reads a response as JSON.
 * @param response - A successful response.
 * @param step - Which call it answered, for the log.
 * @returns The parsed body, which is not trusted.
 * @throws {WriteError} Of kind `invalid` when the body is not JSON.
 */
export const readJson = async (response: Response, step: string): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    logFailure("Write", step);
    throw writeError("invalid", "GitHub did not answer with JSON.");
  }
};

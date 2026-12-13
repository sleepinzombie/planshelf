/**
 * @file Sends requests to the GitHub API with the signed-in user's token, and finds the head
 * commit of the default branch.
 *
 * The head request is conditional: it asks GitHub only whether the branch has moved since the
 * last answer, which GitHub answers with `304 Not Modified` without using any rate limit. It is
 * also what makes GitHub check the user's access, because it is made with the current user's own
 * token on every snapshot.
 */

import "server-only";

import {
  API_BASE,
  API_VERSION,
  REQUEST_TIMEOUT_MS,
  USER_AGENT,
  logFailure,
} from "@/lib/github/api";
import type { RepoConfig } from "@/lib/github/config";

import { errorFor, githubError, invalid } from "./errors";

// Git object names: 40 hex digits, or 64 for repositories that use SHA-256.
export const OBJECT_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

/** Sends one request to the GitHub API and answers with the response, whatever its status. */
export type Call = (
  token: string,
  path: string,
  accept: string,
  step: string,
  etag?: string,
) => Promise<Response>;

/** What the parts of the reader need to talk to GitHub. */
export type Http = {
  /** The path of the repository below the API's base URL. */
  readonly repoPath: string;
  /** Sends one request. */
  readonly call: Call;
  /** Finds the head commit of the default branch. */
  readonly headSha: (token: string) => Promise<string>;
};

/**
 * Creates the way a reader talks to GitHub. The last head commit and its ETag are remembered here,
 * so the next request can ask only whether it has changed.
 * @param repo - The repository to read.
 * @param fetchImpl - The `fetch` to use.
 * @returns The request helpers.
 */
export const createHttp = (repo: RepoConfig, fetchImpl: typeof fetch): Http => {
  const repoPath = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;
  let head: { etag: string; sha: string } | null = null;

  /**
   * Sends one request to the GitHub API.
   * @param token - The signed-in user's access token.
   * @param path - The path below the API's base URL.
   * @param accept - The media type to ask for.
   * @param step - Which call this is, for the log.
   * @param etag - An ETag to send as `If-None-Match`, if the answer may not have changed.
   * @returns The response, whatever its status.
   */
  const call: Call = async (token, path, accept, step, etag) => {
    try {
      return await fetchImpl(`${API_BASE}${path}`, {
        headers: {
          Accept: accept,
          Authorization: `Bearer ${token}`,
          "User-Agent": USER_AGENT,
          "X-GitHub-Api-Version": API_VERSION,
          ...(etag ? { "If-None-Match": etag } : {}),
        },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      logFailure("Repository", step);
      throw githubError("unavailable", "GitHub could not be reached.");
    }
  };

  /**
   * Finds the head commit of the default branch, asking GitHub only whether it has changed
   * since the last answer. This request is what makes GitHub check the user's access.
   * @param token - The signed-in user's access token.
   * @returns The head commit's SHA.
   */
  const headSha = async (token: string): Promise<string> => {
    const step = "reading the head commit";
    const response = await call(
      token,
      `${repoPath}/commits/HEAD`,
      "application/vnd.github.sha",
      step,
      head?.etag,
    );
    if (response.status === 304 && head) {
      return head.sha;
    }
    if (!response.ok) {
      throw errorFor(response, step);
    }
    const sha = (await response.text()).trim();
    if (!OBJECT_SHA.test(sha)) {
      throw invalid(step, "GitHub did not return a commit SHA.");
    }
    const etag = response.headers.get("etag");
    head = etag ? { etag, sha } : null;
    return sha;
  };

  return { repoPath, call, headSha };
};

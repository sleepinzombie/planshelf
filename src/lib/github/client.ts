/**
 * @file Reads the repository Planshelf shows, through the GitHub API, with the signed-in user's
 * own token.
 *
 * A request opens a snapshot: it asks GitHub for the branch's head commit with a conditional
 * request, which answers `304 Not Modified` without using any rate limit while nothing has
 * changed. Only a new head makes it fetch the file tree again, and only a blob it has not seen
 * before is fetched at all. Trees and blobs are named by their SHA, so what is cached under a SHA
 * can never go stale.
 *
 * The cache lives in the memory of one server instance and is bounded. Nothing is written to
 * disk, to a data store or to any cache outside the process. Every snapshot starts with the head
 * request made with the current user's token, so GitHub checks that user's access on every
 * request, and no cached content can be reached without passing it.
 *
 * Failures are logged with a fixed message and an HTTP status at most. Tokens, repository names,
 * paths and response bodies are never logged.
 */

import "server-only";

import { API_BASE, API_VERSION, USER_AGENT } from "./api";
import type { RepoConfig } from "./config";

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
const githubError = (kind: GitHubErrorKind, message: string): GitHubError =>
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

/** One file in the repository's tree. */
export type TreeEntry = {
  /** The file's path from the repository root. */
  path: string;
  /** The file's blob SHA, which changes whenever its content does. */
  sha: string;
  /** The file's size in bytes. */
  size: number;
};

/** The repository as it was at one commit. */
export type Snapshot = {
  /** The head commit this snapshot was read at. */
  readonly sha: string;
  /** Every regular file, in the order GitHub lists them. */
  readonly entries: readonly TreeEntry[];
  /**
   * Reads one file's text, from the cache when it has been read before.
   * @param entry - A file from {@link Snapshot.entries}.
   * @returns The file's content, decoded as UTF-8.
   */
  readonly readText: (entry: TreeEntry) => Promise<string>;
};

/** Reads snapshots of the repository. */
export type Reader = {
  /**
   * Opens a snapshot of the repository's default branch as the user the token belongs to.
   * @param token - The signed-in user's access token.
   * @returns The snapshot.
   * @throws {GitHubError} When GitHub refuses, cannot be reached, or answers something unusable.
   */
  readonly openSnapshot: (token: string) => Promise<Snapshot>;
};

/** What can be tuned, mostly so tests can use small limits and a fake `fetch`. */
export type ReaderOptions = {
  /** The repository to read. */
  repo: RepoConfig;
  /** The `fetch` to use. Defaults to the global one. */
  fetchImpl?: typeof fetch;
  /** The most text kept in memory, counted in bytes. Defaults to 32 MiB. */
  maxCacheBytes?: number;
  /** The largest file that is read, in bytes. Defaults to 1 MiB. */
  maxBlobBytes?: number;
};

const DEFAULT_MAX_CACHE_BYTES = 32 * 1024 * 1024;
const DEFAULT_MAX_BLOB_BYTES = 1024 * 1024;
// Only the newest few trees are worth keeping: the head moves forward and older ones are not asked for.
const MAX_TREES = 3;
const TIMEOUT_MS = 10_000;
// Git object names: 40 hex digits, or 64 for repositories that use SHA-256.
const OBJECT_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
// Regular files only. Symbolic links (120000) and submodules (160000) are not content.
const REGULAR_FILE_MODES = new Set(["100644", "100755"]);

/**
 * Logs a failed GitHub call without anything secret in it.
 * @param step - Which call failed.
 * @param status - The HTTP status, if there was a response.
 */
const logFailure = (step: string, status?: number): void => {
  console.error(`Repository: ${step} failed${status === undefined ? "" : ` (${status})`}.`);
};

/**
 * Turns an unsuccessful response into the error a page can act on.
 * @param response - The response GitHub sent.
 * @param step - Which call it answered, for the log.
 * @returns The error to throw.
 */
const errorFor = (response: Response, step: string): GitHubError => {
  const { status } = response;
  logFailure(step, status);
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
const invalid = (step: string, message: string): GitHubError => {
  logFailure(step);
  return githubError("invalid", message);
};

/**
 * Creates a reader with its own caches. One reader lives as long as the server instance does.
 * @param options - The repository to read and optional limits.
 * @returns The reader.
 * @example
 * const reader = createReader({ repo: { owner: "example-owner", name: "example-plans" } });
 * const snapshot = await reader.openSnapshot(token);
 * const text = await snapshot.readText(snapshot.entries[0]);
 */
export const createReader = (options: ReaderOptions): Reader => {
  const { repo } = options;
  const fetchImpl = options.fetchImpl ?? fetch;
  const maxCacheBytes = options.maxCacheBytes ?? DEFAULT_MAX_CACHE_BYTES;
  const maxBlobBytes = options.maxBlobBytes ?? DEFAULT_MAX_BLOB_BYTES;
  const repoPath = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;

  let head: { etag: string; sha: string } | null = null;
  const trees = new Map<string, TreeEntry[]>();
  const pendingTrees = new Map<string, Promise<TreeEntry[]>>();
  // A Map keeps insertion order, so the first key is always the least recently used one.
  const blobs = new Map<string, string>();
  const pendingBlobs = new Map<string, Promise<string>>();
  let blobBytes = 0;

  /**
   * Sends one request to the GitHub API.
   * @param token - The signed-in user's access token.
   * @param path - The path below the API's base URL.
   * @param accept - The media type to ask for.
   * @param step - Which call this is, for the log.
   * @param etag - An ETag to send as `If-None-Match`, if the answer may not have changed.
   * @returns The response, whatever its status.
   */
  const call = async (
    token: string,
    path: string,
    accept: string,
    step: string,
    etag?: string,
  ): Promise<Response> => {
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
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      logFailure(step);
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

  /**
   * Reads the recursive tree of a commit and keeps only its regular files.
   * @param token - The signed-in user's access token.
   * @param sha - The commit's SHA.
   * @returns The files.
   */
  const fetchTree = async (token: string, sha: string): Promise<TreeEntry[]> => {
    const step = "reading the file tree";
    const response = await call(
      token,
      `${repoPath}/git/trees/${sha}?recursive=1`,
      "application/vnd.github+json",
      step,
    );
    if (!response.ok) {
      throw errorFor(response, step);
    }
    const body = (await response.json()) as { tree?: unknown; truncated?: unknown };
    if (!Array.isArray(body.tree)) {
      throw invalid(step, "GitHub did not return a file tree.");
    }
    // A truncated tree would silently hide files, so it is an error rather than a short list.
    if (body.truncated === true) {
      throw invalid(step, "The repository has too many files for GitHub to list at once.");
    }
    const entries: TreeEntry[] = [];
    for (const item of body.tree as Record<string, unknown>[]) {
      if (item.type !== "blob" || !REGULAR_FILE_MODES.has(String(item.mode))) {
        continue;
      }
      if (
        typeof item.path !== "string" ||
        typeof item.sha !== "string" ||
        !OBJECT_SHA.test(item.sha) ||
        !Number.isSafeInteger(item.size)
      ) {
        throw invalid(step, "GitHub returned a file entry that cannot be read.");
      }
      entries.push({ path: item.path, sha: item.sha, size: item.size as number });
    }
    return entries;
  };

  /**
   * Gets the tree of a commit from the cache, or from GitHub once even when several requests
   * ask for it at the same moment.
   * @param token - The signed-in user's access token.
   * @param sha - The commit's SHA.
   * @returns The files.
   */
  const loadTree = async (token: string, sha: string): Promise<TreeEntry[]> => {
    const cached = trees.get(sha);
    if (cached) {
      return cached;
    }
    const pending = pendingTrees.get(sha);
    if (pending) {
      return pending;
    }
    const request = fetchTree(token, sha)
      .then((entries) => {
        trees.set(sha, entries);
        for (const oldest of [...trees.keys()].slice(0, Math.max(0, trees.size - MAX_TREES))) {
          trees.delete(oldest);
        }
        return entries;
      })
      .finally(() => pendingTrees.delete(sha));
    pendingTrees.set(sha, request);
    return request;
  };

  /**
   * Remembers a file's text, dropping the least recently used files when memory is full.
   * @param sha - The blob's SHA.
   * @param text - The file's content.
   */
  const remember = (sha: string, text: string): void => {
    const bytes = Buffer.byteLength(text);
    if (bytes > maxCacheBytes) {
      return;
    }
    const previous = blobs.get(sha);
    if (previous !== undefined) {
      blobBytes -= Buffer.byteLength(previous);
    }
    blobs.set(sha, text);
    blobBytes += bytes;
    for (const [oldest, oldText] of blobs) {
      if (blobBytes <= maxCacheBytes) {
        break;
      }
      blobs.delete(oldest);
      blobBytes -= Buffer.byteLength(oldText);
    }
  };

  /**
   * Reads a file from GitHub.
   * @param token - The signed-in user's access token.
   * @param sha - The blob's SHA.
   * @returns The file's text.
   */
  const fetchBlob = async (token: string, sha: string): Promise<string> => {
    const step = "reading a file";
    const response = await call(
      token,
      `${repoPath}/git/blobs/${sha}`,
      "application/vnd.github.raw+json",
      step,
    );
    if (!response.ok) {
      throw errorFor(response, step);
    }
    const text = await response.text();
    if (Buffer.byteLength(text) > maxBlobBytes) {
      throw invalid(step, "A file is larger than Planshelf reads.");
    }
    return text;
  };

  /**
   * Gets a file's text from the cache, or from GitHub once even when several requests ask for
   * it at the same moment.
   * @param token - The signed-in user's access token.
   * @param entry - The file to read.
   * @returns The file's text.
   */
  const loadBlob = async (token: string, entry: TreeEntry): Promise<string> => {
    if (!OBJECT_SHA.test(entry.sha)) {
      throw invalid("reading a file", "A file entry has no valid SHA.");
    }
    if (entry.size > maxBlobBytes) {
      throw invalid("reading a file", "A file is larger than Planshelf reads.");
    }
    const cached = blobs.get(entry.sha);
    if (cached !== undefined) {
      // Reading a file makes it the most recently used one.
      blobs.delete(entry.sha);
      blobs.set(entry.sha, cached);
      return cached;
    }
    const pending = pendingBlobs.get(entry.sha);
    if (pending) {
      return pending;
    }
    const request = fetchBlob(token, entry.sha)
      .then((text) => {
        remember(entry.sha, text);
        return text;
      })
      .finally(() => pendingBlobs.delete(entry.sha));
    pendingBlobs.set(entry.sha, request);
    return request;
  };

  /**
   * Opens a snapshot as the user the token belongs to.
   * @param token - The signed-in user's access token.
   * @returns The snapshot.
   */
  const openSnapshot = async (token: string): Promise<Snapshot> => {
    const sha = await headSha(token);
    const entries = await loadTree(token, sha);
    /**
     * Reads one file of this snapshot with the same token that opened it.
     * @param entry - A file from the snapshot.
     * @returns The file's text.
     */
    const readText = (entry: TreeEntry): Promise<string> => loadBlob(token, entry);
    return { sha, entries, readText };
  };

  return { openSnapshot };
};

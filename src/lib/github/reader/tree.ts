/**
 * @file Reads the file tree of a commit. Trees are named by their commit SHA, so what is cached
 * under a SHA can never go stale. Only the newest few are kept, because the head moves forward and
 * older ones are not asked for, and a tree that several requests ask for at the same moment is
 * fetched once.
 */

import "server-only";

import { errorFor, invalid } from "./errors";
import { OBJECT_SHA, type Http } from "./http";
import type { TreeEntry } from "./types";

// Only the newest few trees are worth keeping: the head moves forward and older ones are not asked for.
const MAX_TREES = 3;
// Regular files only. Symbolic links (120000) and submodules (160000) are not content.
const REGULAR_FILE_MODES = new Set(["100644", "100755"]);

/**
 * Creates the reader of file trees, with its own cache.
 * @param http - How to talk to GitHub.
 * @returns A function that gets the tree of a commit, from the cache when it can.
 */
export const createTreeLoader = (
  http: Http,
): ((token: string, sha: string) => Promise<TreeEntry[]>) => {
  const trees = new Map<string, TreeEntry[]>();
  const pendingTrees = new Map<string, Promise<TreeEntry[]>>();

  /**
   * Reads the recursive tree of a commit and keeps only its regular files.
   * @param token - The signed-in user's access token.
   * @param sha - The commit's SHA.
   * @returns The files.
   */
  const fetchTree = async (token: string, sha: string): Promise<TreeEntry[]> => {
    const step = "reading the file tree";
    const response = await http.call(
      token,
      `${http.repoPath}/git/trees/${sha}?recursive=1`,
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

  return loadTree;
};

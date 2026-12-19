/**
 * @file Loads the recent activity for the dashboard from files the catalog has already read.
 *
 * Every plan and doc was read to build the catalog, and the snapshot keeps each file by its blob
 * SHA, so reading them again here asks GitHub for nothing unless a file was evicted from memory.
 * A failure to read a file leaves the feed out instead of breaking the dashboard, which does not
 * depend on it.
 */

import "server-only";

import { readAll, type Catalog } from "@/lib/catalog/catalog";
import { isGitHubError } from "@/lib/github/reader/errors";
import { getRepoConfig } from "@/lib/github/config";
import type { Snapshot } from "@/lib/github/reader/types";
import { repoContextOf, type RepoContext } from "@/lib/markdown/context";

import { activityOf, type ActivityItem } from "./activity";

/** How many entries the feed shows. */
export const ACTIVITY_COUNT = 10;

/** An activity item with what its text needs to be rendered in its own document. */
export type ActivityEntry = ActivityItem & {
  /** The repository around the entry's document, which its links and images are pointed at. */
  context: RepoContext;
};

/**
 * Loads the newest log entries across the repository.
 * @param catalog - What was read from the repository.
 * @param snapshot - The snapshot the catalog was built from.
 * @returns The newest entries first, or none when a file could not be read.
 * @example
 * const activity = await loadActivity(result.catalog, result.snapshot);
 */
export const loadActivity = async (
  catalog: Catalog,
  snapshot: Snapshot,
): Promise<ActivityEntry[]> => {
  try {
    const byPath = new Map(catalog.entries.map((entry) => [entry.path, entry]));
    const files = snapshot.entries.filter((file) => byPath.has(file.path));
    const documents = (await readAll(snapshot, files)).flatMap(({ path, text }) => {
      const entry = byPath.get(path);
      return entry ? [{ entry, text }] : [];
    });
    const repo = getRepoConfig();
    const paths = new Set(snapshot.entries.map((file) => file.path));
    const entries = new Set(byPath.keys());
    return activityOf(documents, ACTIVITY_COUNT).map((item) => ({
      ...item,
      context: repoContextOf({
        path: item.entry.path,
        files: paths,
        entries,
        repos: item.entry.repos,
        sha: snapshot.sha,
        repo,
      }),
    }));
  } catch (error) {
    if (isGitHubError(error)) {
      return [];
    }
    throw error;
  }
};

/**
 * @file Builds the catalog of entries from a snapshot of the repository: every plan and doc with
 * its fields, and where the index file disagrees with the files.
 *
 * The files are read through the snapshot, so each one is fetched at most once while its blob is
 * unchanged. The parsed catalog is kept for the commit it was built from, in the memory of the
 * server instance and nowhere else. It is reached only through a snapshot, which is opened with
 * the current user's token, so it is never handed out without GitHub having checked their access.
 */

import type { Snapshot, TreeEntry } from "@/lib/github/reader/types";

import { listEntries, locateEntry, type Entry } from "./entries";
import { INDEX_PATH, findDrift, parseIndexRows, type Drift } from "./index-file";

/** Everything a page needs to list the repository's plans and docs. */
export type Catalog = {
  /** The commit this catalog was built from. */
  sha: string;
  /** Every plan and doc. */
  entries: readonly Entry[];
  /** Where the index file and the files disagree. */
  drift: readonly Drift[];
  /** Whether the repository has an index file. Without one, every entry is missing its row. */
  hasIndex: boolean;
};

// Files are fetched this many at a time, so a first load of a large repository does not open
// hundreds of connections to GitHub at once.
const CONCURRENCY = 8;

let last: Catalog | undefined;

/**
 * Reads many files, a few at a time, and keeps the results in the order of the list.
 * @param snapshot - The snapshot to read from.
 * @param files - The files to read.
 * @returns Each file's path and text.
 */
export const readAll = async (
  snapshot: Snapshot,
  files: readonly TreeEntry[],
): Promise<{ path: string; text: string }[]> => {
  const results: { path: string; text: string }[] = new Array(files.length);
  let next = 0;
  /**
   * Takes files off the list one after another until none are left.
   * @returns Resolves when this worker has nothing more to read.
   */
  const worker = async (): Promise<void> => {
    while (next < files.length) {
      const index = next;
      next += 1;
      const file = files[index] as TreeEntry;
      results[index] = { path: file.path, text: await snapshot.readText(file) };
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker));
  return results;
};

/**
 * Builds the catalog for a snapshot, or returns the one already built for its commit.
 * @param snapshot - A snapshot opened with the current user's token.
 * @returns The catalog.
 * @throws {GitHubError} When a file cannot be read.
 * @example
 * const catalog = await loadCatalog(await openSnapshot());
 * const plans = catalog.entries.filter((entry) => entry.type === "plan");
 */
export const loadCatalog = async (snapshot: Snapshot): Promise<Catalog> => {
  if (last?.sha === snapshot.sha) {
    return last;
  }
  const index = snapshot.entries.find((entry) => entry.path === INDEX_PATH);
  const [indexText, files] = await Promise.all([
    index ? snapshot.readText(index) : Promise.resolve(""),
    readAll(
      snapshot,
      snapshot.entries.filter((entry) => locateEntry(entry.path)),
    ),
  ]);
  const entries = listEntries(files);
  const catalog: Catalog = {
    sha: snapshot.sha,
    entries,
    drift: findDrift(entries, parseIndexRows(indexText)),
    hasIndex: index !== undefined,
  };
  last = catalog;
  return catalog;
};

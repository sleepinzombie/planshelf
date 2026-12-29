/**
 * @file The shapes the repository reader works with: a file of the tree, a commit that changed a
 * file, the snapshot a request reads from, the reader that opens snapshots, and what can be tuned.
 */

import type { RepoConfig } from "@/lib/github/config";

/** One file in the repository's tree. */
export type TreeEntry = {
  /** The file's path from the repository root. */
  path: string;
  /** The file's blob SHA, which changes whenever its content does. */
  sha: string;
  /** The file's size in bytes. */
  size: number;
};

/** One commit that changed a file. */
export type HistoryCommit = {
  /** The commit's SHA. */
  sha: string;
  /** When it was authored, as the ISO 8601 text GitHub sends, or empty when it was unusable. */
  date: string;
  /** The author's name, cut to a sensible length. */
  author: string;
  /** The first line of the commit message, cut to a sensible length. */
  message: string;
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
  /**
   * Reads one file's bytes, from the cache when it has been read before. Meant for files that are
   * not text, such as images, which would be damaged by being read as text.
   * @param entry - A file from {@link Snapshot.entries}.
   * @returns The file's bytes.
   */
  readonly readBytes: (entry: TreeEntry) => Promise<Uint8Array>;
  /**
   * Lists the commits that changed a file, newest first, as far back as the history reader goes.
   * The path is compared with the snapshot's own files and goes no further when it matches none.
   * @param path - The path of a file in {@link Snapshot.entries}.
   * @returns The commits. The newest one is the version the snapshot holds.
   * @throws {GitHubError} When the path is not a file of the snapshot, or GitHub fails.
   */
  readonly history: (path: string) => Promise<HistoryCommit[]>;
  /**
   * Reads a file as it was at a commit, as text.
   * @param path - The path of a file in {@link Snapshot.entries}.
   * @param commit - The SHA of a commit that changed the file, from {@link Snapshot.history}.
   * @returns The file's content then, decoded as UTF-8.
   * @throws {GitHubError} When the path is not a file of the snapshot, the SHA is not one, the file
   * did not exist then, or GitHub fails.
   */
  readonly readAt: (path: string, commit: string) => Promise<string>;
};

/** Reads snapshots of the repository. */
export type Reader = {
  /**
   * Finds the head commit of the default branch as the user the token belongs to, and reads nothing
   * else.
   * @param token - The signed-in user's access token.
   * @returns The head commit's SHA.
   * @throws {GitHubError} When GitHub refuses, cannot be reached, or answers something unusable.
   */
  readonly headSha: (token: string) => Promise<string>;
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
  /** The largest text file that is read, in bytes. Defaults to 1 MiB. */
  maxBlobBytes?: number;
  /** The most file bytes kept in memory, such as images. Defaults to 16 MiB. */
  maxByteCacheBytes?: number;
  /** The largest file that is read as bytes, in bytes. Defaults to 5 MiB. */
  maxFileBytes?: number;
};

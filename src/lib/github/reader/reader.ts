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
 * This module puts the parts together: the requests, the tree, the files and the history. It
 * creates the memory they share once, so one reader lives as long as the server instance does.
 */

import "server-only";

import { createFlights, createSizedCache } from "@/lib/github/lru";

import { githubError } from "./errors";
import {
  createFileLoader,
  sizeOfBytes,
  sizeOfText,
  type ByteCache,
  type ByteFlights,
  type TextCache,
  type TextFlights,
} from "./files";
import { createHistoryLoader } from "./history";
import { createHttp } from "./http";
import { createTreeLoader } from "./tree";
import type { HistoryCommit, Reader, ReaderOptions, Snapshot, TreeEntry } from "./types";

const DEFAULT_MAX_CACHE_BYTES = 32 * 1024 * 1024;
const DEFAULT_MAX_BLOB_BYTES = 1024 * 1024;
const DEFAULT_MAX_BYTE_CACHE_BYTES = 16 * 1024 * 1024;
const DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024;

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
  const maxBlobBytes = options.maxBlobBytes ?? DEFAULT_MAX_BLOB_BYTES;
  const http = createHttp(options.repo, options.fetchImpl ?? fetch);

  // Text and earlier versions share one bounded memory, and files read as bytes have another.
  const texts: TextCache = createSizedCache<string>(
    options.maxCacheBytes ?? DEFAULT_MAX_CACHE_BYTES,
    sizeOfText,
  );
  const textFlights: TextFlights = createFlights<string>();
  const bytes: ByteCache = createSizedCache<Uint8Array>(
    options.maxByteCacheBytes ?? DEFAULT_MAX_BYTE_CACHE_BYTES,
    sizeOfBytes,
  );
  const byteFlights: ByteFlights = createFlights<Uint8Array>();

  const loadTree = createTreeLoader(http);
  const files = createFileLoader({
    http,
    texts,
    textFlights,
    bytes,
    byteFlights,
    maxBlobBytes,
    maxFileBytes: options.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES,
  });
  const histories = createHistoryLoader({ http, texts, textFlights, maxBlobBytes });

  /**
   * Opens a snapshot as the user the token belongs to.
   * @param token - The signed-in user's access token.
   * @returns The snapshot.
   */
  const openSnapshot = async (token: string): Promise<Snapshot> => {
    const sha = await http.headSha(token);
    const entries = await loadTree(token, sha);
    /**
     * Reads one file of this snapshot as text, with the same token that opened it.
     * @param entry - A file from the snapshot.
     * @returns The file's text.
     */
    const readText = (entry: TreeEntry): Promise<string> => files.readText(token, entry);
    /**
     * Reads one file of this snapshot as bytes, with the same token that opened it.
     * @param entry - A file from the snapshot.
     * @returns The file's bytes.
     */
    const readBytes = (entry: TreeEntry): Promise<Uint8Array> => files.readBytes(token, entry);
    /**
     * Checks that a path is one of the snapshot's own files, so nothing else is asked of GitHub.
     * @param path - A path from a request.
     * @throws {GitHubError} When the snapshot has no such file.
     */
    const requireFile = (path: string): void => {
      if (!entries.some((entry) => entry.path === path)) {
        throw githubError("not-found", "The repository has no such file.");
      }
    };
    /**
     * Lists the commits that changed one file of this snapshot.
     * @param path - The path of a file of the snapshot.
     * @returns The commits, newest first.
     */
    const history = async (path: string): Promise<HistoryCommit[]> => {
      requireFile(path);
      return histories.loadHistory(token, sha, path);
    };
    /**
     * Reads one file of this snapshot as it was at a commit.
     * @param path - The path of a file of the snapshot.
     * @param commit - The commit's SHA.
     * @returns The file's text then.
     */
    const readAt = async (path: string, commit: string): Promise<string> => {
      requireFile(path);
      return histories.loadAt(token, path, commit);
    };
    return { sha, entries, readText, readBytes, history, readAt };
  };

  return { openSnapshot, headSha: http.headSha };
};

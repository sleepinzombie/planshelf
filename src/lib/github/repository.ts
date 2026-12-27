/**
 * @file The one reader pages and route handlers use. It is created the first time it is needed,
 * from the environment, and then lives as long as the server instance does, so its cache is
 * shared by every request that instance handles.
 */

import "server-only";

import { requireAccessToken } from "@/lib/auth/viewer";

import { createReader } from "./reader/reader";
import { type Reader, type Snapshot } from "./reader/types";
import { getRepoConfig } from "./config";
import { getWriteConfig } from "./write/config";
import { createWriter, type Writer } from "./write/commit";

let reader: Reader | undefined;
let writer: Writer | undefined;

/**
 * Returns the server instance's writer, creating it on first use. It is created from the same
 * repository configuration as the reader, so it can only ever write to the repository that is
 * shown. It throws, naming the variable, when the author or the time zone is not set.
 * @returns The writer.
 */
export const getWriter = (): Writer => {
  writer ??= createWriter({ repo: getRepoConfig(), author: getWriteConfig().author });
  return writer;
};

/**
 * Returns the server instance's reader, creating it on first use.
 * @returns The reader.
 */
const getReader = (): Reader => {
  reader ??= createReader({ repo: getRepoConfig() });
  return reader;
};

/**
 * Finds the head commit of the repository as the signed-in user, without reading any of it.
 * @returns The head commit's SHA.
 * @throws {GitHubError} When GitHub refuses, cannot be reached, or answers something unusable.
 * @example
 * const sha = await readHeadSha();
 */
export const readHeadSha = async (): Promise<string> =>
  getReader().headSha(await requireAccessToken());

/**
 * Opens a snapshot of the repository as the signed-in user. Without a usable session it
 * redirects to sign-in, like {@link requireAccessToken}.
 * @returns The snapshot.
 * @throws {GitHubError} When GitHub refuses, cannot be reached, or answers something unusable.
 * @example
 * const snapshot = await openSnapshot();
 * const plans = snapshot.entries.filter((entry) => entry.path.endsWith(".md"));
 */
export const openSnapshot = async (): Promise<Snapshot> =>
  getReader().openSnapshot(await requireAccessToken());

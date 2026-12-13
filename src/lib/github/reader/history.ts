/**
 * @file Reads the history of a file: the commits that changed it, and the file as it was at one of
 * them. A history at a given head never changes, and neither does a commit, so what is cached
 * under them never goes stale. A history or a version that several requests ask for at the same
 * moment is fetched once. Versions are kept in the same bounded memory as the files themselves.
 */

import "server-only";

import { createFlights } from "@/lib/github/lru";

import { errorFor, invalid } from "./errors";
import { decodeText, sizeOfText, type TextCache, type TextFlights } from "./files";
import { OBJECT_SHA, type Http } from "./http";
import type { HistoryCommit } from "./types";

// The most commits listed for one file. A file with more has its oldest ones left out.
const MAX_HISTORY = 100;
// Histories are small, but there is one per file and per head, so only the newest are kept.
const MAX_HISTORIES = 200;
const MAX_AUTHOR_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 200;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/** What the reader of histories needs. */
export type HistoryLoaderOptions = {
  /** How to talk to GitHub. */
  http: Http;
  /** Where text is remembered, which earlier versions share with the files. */
  texts: TextCache;
  /** The reads of text that are under way. */
  textFlights: TextFlights;
  /** The largest text that is read, in bytes. */
  maxBlobBytes: number;
};

/** Reads the history of a file. */
export type HistoryLoader = {
  /** Lists the commits that changed a file as of a head, newest first. */
  readonly loadHistory: (token: string, head: string, path: string) => Promise<HistoryCommit[]>;
  /** Reads a file as it was at a commit. */
  readonly loadAt: (token: string, path: string, commit: string) => Promise<string>;
};

/**
 * Encodes a file's path for the contents endpoint, one part at a time so a slash stays a slash.
 * @param path - The file's path from the repository root.
 * @returns The encoded path.
 */
const contentsPath = (path: string): string => path.split("/").map(encodeURIComponent).join("/");

/**
 * Turns one commit from the commits endpoint into what the app keeps of it.
 * @param item - One element of GitHub's list.
 * @returns The commit, or null when it has no usable SHA.
 */
const toHistoryCommit = (item: unknown): HistoryCommit | null => {
  const record = (item ?? {}) as { sha?: unknown; commit?: unknown };
  if (typeof record.sha !== "string" || !OBJECT_SHA.test(record.sha)) {
    return null;
  }
  const commit = (record.commit ?? {}) as { message?: unknown; author?: unknown };
  const author = (commit.author ?? {}) as { name?: unknown; date?: unknown };
  return {
    sha: record.sha,
    date: typeof author.date === "string" && ISO_DATE.test(author.date) ? author.date : "",
    author: typeof author.name === "string" ? author.name.slice(0, MAX_AUTHOR_LENGTH) : "",
    message:
      typeof commit.message === "string"
        ? (commit.message.split(/\r?\n/)[0] ?? "").slice(0, MAX_MESSAGE_LENGTH)
        : "",
  };
};

/**
 * Creates the reader of histories, with its own cache of them.
 * @param options - How to talk to GitHub and where earlier versions are remembered.
 * @returns The reader.
 */
export const createHistoryLoader = (options: HistoryLoaderOptions): HistoryLoader => {
  const { http, texts, textFlights, maxBlobBytes } = options;
  const histories = new Map<string, HistoryCommit[]>();
  const historyFlights = createFlights<HistoryCommit[]>();

  /**
   * Gets the history of a file at a head, from the cache or from GitHub once even when several
   * requests ask for it at the same moment. A history at a given head never changes.
   * @param token - The signed-in user's access token.
   * @param head - The snapshot's head commit.
   * @param path - The path of a file of that snapshot.
   * @returns The commits, newest first.
   */
  const loadHistory = (token: string, head: string, path: string): Promise<HistoryCommit[]> => {
    const key = `${head}:${path}`;
    const cached = histories.get(key);
    if (cached) {
      return Promise.resolve(cached);
    }
    return historyFlights.run(key, async () => {
      const step = "reading a file's history";
      const response = await http.call(
        token,
        `${http.repoPath}/commits?sha=${head}&path=${encodeURIComponent(path)}&per_page=${MAX_HISTORY}`,
        "application/vnd.github+json",
        step,
      );
      if (!response.ok) {
        throw errorFor(response, step);
      }
      const body = (await response.json()) as unknown;
      if (!Array.isArray(body)) {
        throw invalid(step, "GitHub did not return a list of commits.");
      }
      const commits = body.flatMap((item) => toHistoryCommit(item) ?? []);
      histories.set(key, commits);
      for (const oldest of [...histories.keys()].slice(
        0,
        Math.max(0, histories.size - MAX_HISTORIES),
      )) {
        histories.delete(oldest);
      }
      return commits;
    });
  };

  /**
   * Gets a file as it was at a commit, from the cache or from GitHub once. A commit never changes,
   * so what is cached under it never goes stale.
   * @param token - The signed-in user's access token.
   * @param path - The path of a file of the snapshot.
   * @param commit - The commit's SHA.
   * @returns The file's text.
   */
  const loadAt = (token: string, path: string, commit: string): Promise<string> => {
    const step = "reading an earlier version";
    if (!OBJECT_SHA.test(commit)) {
      throw invalid(step, "A version has no valid commit SHA.");
    }
    const key = `at:${commit}:${path}`;
    const cached = texts.get(key);
    if (cached !== undefined) {
      return Promise.resolve(cached);
    }
    return textFlights.run(key, async () => {
      const response = await http.call(
        token,
        `${http.repoPath}/contents/${contentsPath(path)}?ref=${commit}`,
        "application/vnd.github.raw+json",
        step,
      );
      if (!response.ok) {
        throw errorFor(response, step);
      }
      const text = await decodeText(response);
      if (sizeOfText(text) > maxBlobBytes) {
        throw invalid(step, "A file is larger than Planshelf reads.");
      }
      texts.set(key, text);
      return text;
    });
  };

  return { loadHistory, loadAt };
};

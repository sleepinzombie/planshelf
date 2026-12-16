/**
 * @file Reads the content of files by their blob SHA, as text or as bytes. Files are named by
 * their blob SHA, so what is cached under one never goes stale. A file that several requests ask
 * for at the same moment is fetched once, and one that is too large is refused before it is
 * fetched and again when it arrives, because the tree's size is only a first check.
 */

import "server-only";

import { createFlights, createSizedCache } from "@/lib/github/lru";

import { errorFor, invalid } from "./errors";
import { OBJECT_SHA, type Http } from "./http";
import type { TreeEntry } from "./types";

/** Where text is remembered, counted in bytes. */
export type TextCache = ReturnType<typeof createSizedCache<string>>;
/** The reads of text that are under way. */
export type TextFlights = ReturnType<typeof createFlights<string>>;
/** Where bytes are remembered, counted in bytes. */
export type ByteCache = ReturnType<typeof createSizedCache<Uint8Array>>;
/** The reads of bytes that are under way. */
export type ByteFlights = ReturnType<typeof createFlights<Uint8Array>>;

/**
 * Reads a response as text.
 * @param response - The response.
 * @returns Its body as text.
 */
export const decodeText = (response: Response): Promise<string> => response.text();

/**
 * Measures text in bytes, as it would be stored.
 * @param text - The text.
 * @returns Its size in UTF-8 bytes.
 */
export const sizeOfText = (text: string): number => Buffer.byteLength(text);

/**
 * Reads a response as bytes.
 * @param response - The response.
 * @returns Its body as bytes.
 */
const decodeBytes = async (response: Response): Promise<Uint8Array> =>
  new Uint8Array(await response.arrayBuffer());

/**
 * Measures bytes.
 * @param data - The bytes.
 * @returns Their number.
 */
export const sizeOfBytes = (data: Uint8Array): number => data.byteLength;

/** What the reader of files needs. */
export type FileLoaderOptions = {
  /** How to talk to GitHub. */
  http: Http;
  /** Where text is remembered. */
  texts: TextCache;
  /** The reads of text that are under way. */
  textFlights: TextFlights;
  /** Where bytes are remembered. */
  bytes: ByteCache;
  /** The reads of bytes that are under way. */
  byteFlights: ByteFlights;
  /** The largest text file that is read, in bytes. */
  maxBlobBytes: number;
  /** The largest file that is read as bytes, in bytes. */
  maxFileBytes: number;
};

/** Reads files, as text or as bytes. */
export type FileLoader = {
  /** Reads one file as text. */
  readonly readText: (token: string, entry: TreeEntry) => Promise<string>;
  /** Reads one file as bytes. */
  readonly readBytes: (token: string, entry: TreeEntry) => Promise<Uint8Array>;
};

/**
 * Creates the reader of files.
 * @param options - How to talk to GitHub, where to remember files and how large they may be.
 * @returns The reader.
 */
export const createFileLoader = (options: FileLoaderOptions): FileLoader => {
  const { http, texts, textFlights, bytes, byteFlights, maxBlobBytes, maxFileBytes } = options;

  /**
   * Gets a file from the cache, or from GitHub once even when several requests ask for it at the
   * same moment. Files are named by their blob SHA, so what is cached under one never goes stale.
   * @param token - The signed-in user's access token.
   * @param entry - The file to read.
   * @param kind - How the file is read, which decides the cache, the size limit and the decoding.
   * @param kind.cache - Where files read this way are remembered.
   * @param kind.flights - The reads of this kind that are under way.
   * @param kind.limit - The largest file that is read this way, in bytes.
   * @param kind.decode - Turns GitHub's answer into the value to keep.
   * @param kind.sizeOf - Measures a value, to check it against the limit.
   * @returns The file's content.
   */
  const loadFile = async <T>(
    token: string,
    entry: TreeEntry,
    kind: {
      cache: ReturnType<typeof createSizedCache<T>>;
      flights: ReturnType<typeof createFlights<T>>;
      limit: number;
      decode: (response: Response) => Promise<T>;
      sizeOf: (value: T) => number;
    },
  ): Promise<T> => {
    const step = "reading a file";
    if (!OBJECT_SHA.test(entry.sha)) {
      throw invalid(step, "A file entry has no valid SHA.");
    }
    if (entry.size > kind.limit) {
      throw invalid(step, "A file is larger than Planshelf reads.");
    }
    const cached = kind.cache.get(entry.sha);
    if (cached !== undefined) {
      return cached;
    }
    return kind.flights.run(entry.sha, async () => {
      const response = await http.call(
        token,
        `${http.repoPath}/git/blobs/${entry.sha}`,
        "application/vnd.github.raw+json",
        step,
      );
      if (!response.ok) {
        throw errorFor(response, step);
      }
      const value = await kind.decode(response);
      // The tree's size is only a first check, so what actually arrived is checked too.
      if (kind.sizeOf(value) > kind.limit) {
        throw invalid(step, "A file is larger than Planshelf reads.");
      }
      kind.cache.set(entry.sha, value);
      return value;
    });
  };

  /**
   * Reads one file as text.
   * @param token - The signed-in user's access token.
   * @param entry - A file from a snapshot.
   * @returns The file's text.
   */
  const readText = (token: string, entry: TreeEntry): Promise<string> =>
    loadFile(token, entry, {
      cache: texts,
      flights: textFlights,
      limit: maxBlobBytes,
      decode: decodeText,
      sizeOf: sizeOfText,
    });

  /**
   * Reads one file as bytes.
   * @param token - The signed-in user's access token.
   * @param entry - A file from a snapshot.
   * @returns The file's bytes.
   */
  const readBytes = (token: string, entry: TreeEntry): Promise<Uint8Array> =>
    loadFile(token, entry, {
      cache: bytes,
      flights: byteFlights,
      limit: maxFileBytes,
      decode: decodeBytes,
      sizeOf: sizeOfBytes,
    });

  return { readText, readBytes };
};

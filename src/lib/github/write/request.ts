/**
 * @file What a commit request holds and the checks it passes before anything is sent to GitHub.
 * Every value in it may come from a browser, so it is checked here rather than trusted.
 */

import { OBJECT_SHA } from "@/lib/github/reader/http";

import { writeError } from "./errors";
import { isWritablePath } from "./paths";

/** One file to write in the commit. */
export type FileWrite = {
  /** The path from the repository root. Only a plan, a doc or the index may be written. */
  path: string;
  /** The whole new content. */
  text: string;
};

/** A commit to make. */
export type CommitRequest = {
  /** The head commit of the branch that the editor started from. */
  baseSha: string;
  /** The files the commit adds or changes. */
  files: readonly FileWrite[];
  /** The commit message, a subject and optionally a body. */
  message: string;
};

/** The most files one commit holds: an entry, the index and an entry that it replaces. */
export const MAX_FILES = 5;
/** The largest file that is written, in bytes. */
export const MAX_FILE_BYTES = 1_000_000;
/** The longest commit message, in characters. */
export const MAX_MESSAGE_LENGTH = 4000;

/**
 * Checks a commit request and throws when it is not allowed. Nothing has been sent to GitHub when
 * this throws.
 * @param request - The request.
 * @throws {WriteError} Of kind `refused`, with a fixed message that holds none of the values.
 * @example
 * checkRequest({ baseSha, files: [{ path: "INDEX.md", text: "# Index\n" }], message: "Update the index" });
 */
export const checkRequest = (request: CommitRequest): void => {
  if (!OBJECT_SHA.test(request.baseSha)) {
    throw writeError("refused", "The base commit is not a commit SHA.");
  }
  const message = request.message.trim();
  if (
    message === "" ||
    request.message.length > MAX_MESSAGE_LENGTH ||
    request.message.includes("\0")
  ) {
    throw writeError("refused", "The commit message is empty, too long or not text.");
  }
  if (request.files.length === 0 || request.files.length > MAX_FILES) {
    throw writeError("refused", "A commit holds between one and five files.");
  }
  const seen = new Set<string>();
  for (const file of request.files) {
    if (!isWritablePath(file.path)) {
      throw writeError("refused", "A path is not one the app may write.");
    }
    if (seen.has(file.path)) {
      throw writeError("refused", "A path is given twice.");
    }
    seen.add(file.path);
    if (file.text.includes("\0") || Buffer.byteLength(file.text) > MAX_FILE_BYTES) {
      throw writeError("refused", "A file is too large or not text.");
    }
  }
};

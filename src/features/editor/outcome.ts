/**
 * @file What the editor's server code shares between editing and creating: how a failure becomes
 * the state the page shows, which errors from GitHub the page can explain, and how a file's change
 * is turned into the lines the review shows.
 */

import "server-only";

import { diffLines, withContext } from "@/lib/diff/diff";
import { isGitHubError } from "@/lib/github/reader/errors";
import { isWriteError } from "@/lib/github/write/errors";

import type { EditState, FailureReason, ReviewDiff } from "./edit-state";

/** A save that went through. */
export type Saved = { status: "saved"; path: string };

/**
 * Builds a failed state.
 * @param reason - Why.
 * @param problems - What is wrong with the values.
 * @param findings - What a scan found.
 * @returns The state.
 * @example
 * failed("conflict");
 */
export const failed = (
  reason: FailureReason,
  problems: string[] = [],
  findings: string[] = [],
): EditState => ({
  status: "failed",
  reason,
  problems,
  findings,
});

/**
 * Turns an error from reading or writing into the reason the page explains.
 * @param error - Anything that was thrown.
 * @returns The reason, or null when the error is not one from GitHub, which is then thrown on so a
 * redirect to sign-in keeps its meaning.
 */
export const reasonOf = (error: unknown): FailureReason | null => {
  if (!isWriteError(error) && !isGitHubError(error)) {
    return null;
  }
  if (error.kind === "refused") {
    return "invalid";
  }
  return error.kind === "invalid" ? "unavailable" : error.kind;
};

/**
 * Compares the old and the new text of a file for the review. A file that does not exist yet has
 * the empty text, so every line of it shows as added.
 * @param path - The file's path.
 * @param before - The text now.
 * @param after - The text after the save.
 * @returns The lines that change.
 */
export const reviewOf = (path: string, before: string, after: string): ReviewDiff => {
  const lines = diffLines(before, after);
  return {
    path,
    rows: lines ? withContext(lines) : [],
    added: lines?.filter((line) => line.type === "add").length ?? 0,
    removed: lines?.filter((line) => line.type === "remove").length ?? 0,
    tooLarge: lines === null,
  };
};

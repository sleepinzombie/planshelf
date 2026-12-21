/**
 * @file Does what the editor's form asks for, on the server. It opens the repository as the
 * signed-in user, refuses when the repository has moved since the editor loaded it, prepares the
 * files with the authoring rules, and then either shows what would change or makes the commit. The
 * text, the index and the date are all worked out here from what GitHub holds, never taken from the
 * form, so a forged post can change nothing but the entry it names.
 */

import "server-only";

import { prepareEdit } from "@/lib/authoring/prepare-edit";
import { todayIn } from "@/lib/authoring/dates";
import { parseFrontMatter } from "@/lib/catalog/front-matter";
import { INDEX_PATH } from "@/lib/catalog/index-file";
import { diffLines, withContext } from "@/lib/diff/diff";
import { logFailure } from "@/lib/github/api";
import { isGitHubError } from "@/lib/github/reader/errors";
import { getWriter, openSnapshot } from "@/lib/github/repository";
import { getWriteConfig } from "@/lib/github/write/config";
import { isWriteError } from "@/lib/github/write/errors";

import type { EditRequest } from "./edit-input";
import type { EditState, FailureReason, ReviewDiff } from "./edit-state";

/** A save that went through. */
export type Saved = { status: "saved"; path: string };

/**
 * Builds a failed state.
 * @param reason - Why.
 * @param problems - What is wrong with the values.
 * @param findings - What a scan found.
 * @returns The state.
 */
const failed = (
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
const reasonOf = (error: unknown): FailureReason | null => {
  if (!isWriteError(error) && !isGitHubError(error)) {
    return null;
  }
  if (error.kind === "refused") {
    return "invalid";
  }
  return error.kind === "invalid" ? "unavailable" : error.kind;
};

/**
 * Compares the old and the new text of a file for the review.
 * @param path - The file's path.
 * @param before - The text now.
 * @param after - The text after the save.
 * @returns The lines that change.
 */
const reviewOf = (path: string, before: string, after: string): ReviewDiff => {
  const lines = diffLines(before, after);
  return {
    path,
    rows: lines ? withContext(lines) : [],
    added: lines?.filter((line) => line.type === "add").length ?? 0,
    removed: lines?.filter((line) => line.type === "remove").length ?? 0,
    tooLarge: lines === null,
  };
};

/**
 * Does what the form asks for.
 * @param request - The checked form.
 * @param token - The signed-in user's access token, for the commit.
 * @returns The review to show, the reason the save did not go ahead, or that it was saved.
 * @example
 * const outcome = await performEdit(request, await requireAccessToken());
 */
export const performEdit = async (
  request: EditRequest,
  token: string,
): Promise<EditState | Saved> => {
  let timeZone: string;
  try {
    timeZone = getWriteConfig().timeZone;
  } catch {
    logFailure("Save", "reading the settings");
    return failed("not-set-up");
  }
  try {
    const snapshot = await openSnapshot();
    if (snapshot.sha !== request.base) {
      return failed("conflict");
    }
    const file = snapshot.entries.find((entry) => entry.path === request.path);
    const index = snapshot.entries.find((entry) => entry.path === INDEX_PATH);
    if (!file || !index) {
      return failed("not-found");
    }
    const [original, indexText] = await Promise.all([
      snapshot.readText(file),
      snapshot.readText(index),
    ]);
    const prepared = prepareEdit({
      path: request.path,
      original,
      indexText,
      changes: request.changes,
      body: request.body,
      today: todayIn(timeZone),
    });
    if (!prepared.ok) {
      // Only invalid values need listing. The notice for the other reasons already says it all.
      return failed(
        prepared.reason,
        prepared.reason === "invalid" ? prepared.problems.map((problem) => problem.message) : [],
        prepared.findings.map((finding) => `line ${finding.line}: ${finding.message}`),
      );
    }
    const entry = prepared.files.find((candidate) => candidate.path === prepared.path);
    if (!entry) {
      throw new Error("The prepared save has no entry.");
    }
    const defaultMessage = `Update ${parseFrontMatter(entry.text).title || request.path}`;
    if (request.intent === "review") {
      return {
        status: "review",
        diffs: [
          reviewOf(entry.path, original, entry.text),
          ...prepared.files
            .filter((candidate) => candidate.path === INDEX_PATH)
            .map((candidate) => reviewOf(candidate.path, indexText, candidate.text)),
        ],
        warnings: prepared.warnings.map((warning) => `line ${warning.line}: ${warning.message}`),
        defaultMessage,
      };
    }
    await getWriter().commit(token, {
      baseSha: snapshot.sha,
      files: prepared.files,
      message: request.message.trim() || defaultMessage,
    });
    return { status: "saved", path: request.path };
  } catch (error) {
    const reason = reasonOf(error);
    if (reason === null) {
      throw error;
    }
    return failed(reason);
  }
};

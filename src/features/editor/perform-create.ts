/**
 * @file Does what the New page's form asks for, on the server. It opens the repository as the
 * signed-in user, refuses when the repository has moved since the page loaded, prepares the new
 * file, its index row and the change to an entry it replaces with the authoring rules, and then
 * either shows what would change or makes the commit. The date, the index and the replaced entry
 * are all worked out here from what GitHub holds, never taken from the form.
 */

import "server-only";

import { createSubject } from "@/lib/authoring/commit-subject";
import { todayIn } from "@/lib/authoring/dates";
import { prepareCreate } from "@/lib/authoring/prepare-create";
import type { Ready } from "@/lib/authoring/result";
import { INDEX_PATH } from "@/lib/catalog/index-file";
import { logFailure } from "@/lib/github/api";
import { getWriter, openSnapshot } from "@/lib/github/repository";
import { getWriteConfig } from "@/lib/github/write/config";

import type { CreateRequest } from "./create-input";
import type { EditState, ReviewDiff } from "./edit-state";
import { failed, reasonOf, reviewOf, type Saved } from "./outcome";

/**
 * Builds the review of what a save would change: the new file, the index and an entry it replaces.
 * @param request - The checked form.
 * @param prepared - The files the save would write.
 * @param indexText - The index as it is now.
 * @param supersededText - The text of the entry that is replaced, if there is one.
 * @param defaultMessage - The commit message used when the user writes none.
 * @returns The review state.
 */
const reviewState = (
  request: CreateRequest,
  prepared: Ready,
  indexText: string,
  supersededText: string | undefined,
  defaultMessage: string,
): EditState => {
  const before = new Map<string, string>([[INDEX_PATH, indexText]]);
  if (request.supersedes && supersededText !== undefined) {
    before.set(request.supersedes, supersededText);
  }
  const diffs: ReviewDiff[] = prepared.files.map((file) =>
    reviewOf(file.path, before.get(file.path) ?? "", file.text),
  );
  return {
    status: "review",
    diffs,
    warnings: prepared.warnings.map((warning) => `line ${warning.line}: ${warning.message}`),
    defaultMessage,
  };
};

/**
 * Does what the form asks for.
 * @param request - The checked form.
 * @param token - The signed-in user's access token, for the commit.
 * @returns The review to show, the reason the save did not go ahead, or that it was saved.
 * @example
 * const outcome = await performCreate(request, await requireAccessToken());
 */
export const performCreate = async (
  request: CreateRequest,
  token: string,
): Promise<EditState | Saved> => {
  let timeZone: string;
  try {
    timeZone = getWriteConfig().timeZone;
  } catch {
    logFailure("Create", "reading the settings");
    return failed("not-set-up");
  }
  try {
    const snapshot = await openSnapshot();
    if (snapshot.sha !== request.base) {
      return failed("conflict");
    }
    const index = snapshot.entries.find((entry) => entry.path === INDEX_PATH);
    if (!index) {
      return failed("not-found");
    }
    const older = request.supersedes
      ? snapshot.entries.find((entry) => entry.path === request.supersedes)
      : undefined;
    const [indexText, supersededText] = await Promise.all([
      snapshot.readText(index),
      older ? snapshot.readText(older) : Promise.resolve(undefined),
    ]);
    const prepared = prepareCreate({
      type: request.type,
      project: request.project,
      title: request.title,
      ...(request.status ? { status: request.status } : {}),
      ...(request.type === "doc" && request.kind ? { kind: request.kind } : {}),
      repos: request.repos,
      ...(request.supersedes ? { supersedes: request.supersedes } : {}),
      ...(request.type === "doc" ? { related: request.related } : {}),
      source: request.source,
      ...(request.slug ? { slug: request.slug } : {}),
      body: request.body,
      indexText,
      existingPaths: new Set(snapshot.entries.map((entry) => entry.path)),
      ...(supersededText === undefined ? {} : { supersededText }),
      allowNewProject: request.newProject,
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
    const defaultMessage = createSubject(request.type, request.project, request.title);
    if (request.intent === "review") {
      return reviewState(request, prepared, indexText, supersededText, defaultMessage);
    }
    await getWriter().commit(token, {
      baseSha: snapshot.sha,
      files: prepared.files,
      message: request.message.trim() || defaultMessage,
    });
    return { status: "saved", path: prepared.path };
  } catch (error) {
    const reason = reasonOf(error);
    if (reason === null) {
      throw error;
    }
    return failed(reason);
  }
};

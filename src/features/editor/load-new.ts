/**
 * @file Loads what the New page needs: the head commit it starts from, the projects that exist, and
 * the plans and docs a new one could replace. Only text that is already in the catalog is sent to the
 * page, and nothing of any file's content.
 */

import "server-only";

import { listProjects } from "@/lib/authoring/prepare-create";
import { todayIn } from "@/lib/authoring/dates";
import type { EntryType } from "@/lib/catalog/entries";
import { loadRepository } from "@/lib/catalog/load";
import { logFailure } from "@/lib/github/api";
import type { GitHubErrorKind } from "@/lib/github/reader/errors";
import { getWriteConfig } from "@/lib/github/write/config";

/** An entry a new one could replace. */
export type ReplaceChoice = {
  path: string;
  title: string;
  type: EntryType;
  status: string;
};

/** What loading the New page came to. */
export type NewPageResult =
  | {
      status: "ok";
      /** The commit the page starts from, which the save checks again. */
      sha: string;
      /** The projects that have at least one entry, sorted. */
      projects: string[];
      /** Every plan and doc, for the choice of what a new one replaces. */
      choices: ReplaceChoice[];
      /** Today's date in the owner's time zone, for the file name of a plan. Empty when saving is off. */
      today: string;
      /** Whether the author and the time zone are set, which saving needs. */
      canSave: boolean;
    }
  | { status: "error"; kind: GitHubErrorKind };

/**
 * Loads the New page as the signed-in user.
 * @returns What the page needs, or the kind of failure GitHub reported.
 * @example
 * const result = await loadNewPage();
 */
export const loadNewPage = async (): Promise<NewPageResult> => {
  const repository = await loadRepository();
  if (repository.status === "error") {
    return repository;
  }
  const { catalog, snapshot } = repository;
  let today = "";
  try {
    today = todayIn(getWriteConfig().timeZone);
  } catch {
    logFailure("New", "reading the settings");
  }
  return {
    status: "ok",
    sha: snapshot.sha,
    projects: listProjects(snapshot.entries.map((entry) => entry.path)),
    choices: catalog.entries.map(({ path, title, type, status }) => ({
      path,
      title,
      type,
      status,
    })),
    today,
    canSave: today !== "",
  };
};

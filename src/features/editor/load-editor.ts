/**
 * @file Loads what the editor needs for one entry: its front matter as written, the text below it,
 * and the commit it was read at, which the save checks again. Only entries the repository lists can
 * be edited, so a path that matches nothing is "not found" without a file having been read.
 */

import "server-only";

import { splitDocument, normaliseNewlines } from "@/lib/authoring/document";
import type { Entry } from "@/lib/catalog/entries";
import { parseFrontMatter } from "@/lib/catalog/front-matter";
import { loadRepository } from "@/lib/catalog/load";
import { logFailure } from "@/lib/github/api";
import { isGitHubError, type GitHubErrorKind } from "@/lib/github/reader/errors";
import { getWriteConfig } from "@/lib/github/write/config";

/** What loading the editor came to. */
export type EditorResult =
  | {
      status: "ok";
      entry: Entry;
      /** The front matter values as written, by key. */
      fields: Record<string, string>;
      /** Everything after the front matter. */
      body: string;
      /** The commit that was read. */
      sha: string;
      /** Whether the author and the time zone are set, which saving needs. */
      canSave: boolean;
    }
  | { status: "not-found" }
  | { status: "no-front-matter"; entry: Entry }
  | { status: "error"; kind: GitHubErrorKind };

/**
 * Tells whether the settings that saving needs are in place. A missing one is logged without its
 * value, and the editor then says saving is switched off.
 * @returns Whether the author and the time zone are set and valid.
 */
const canSave = (): boolean => {
  try {
    getWriteConfig();
    return true;
  } catch {
    logFailure("Editor", "reading the settings");
    return false;
  }
};

/**
 * Loads an entry for editing, as the signed-in user.
 * @param path - A path that has already passed `parseViewPath`.
 * @returns The entry, why it cannot be edited, or the kind of failure GitHub reported.
 * @example
 * const result = await loadEditor("plans/example-project/2026-01-01-a.md");
 */
export const loadEditor = async (path: string): Promise<EditorResult> => {
  const repository = await loadRepository();
  if (repository.status === "error") {
    return repository;
  }
  const { catalog, snapshot } = repository;
  const entry = catalog.entries.find((candidate) => candidate.path === path);
  const file = snapshot.entries.find((candidate) => candidate.path === path);
  if (!entry || !file) {
    return { status: "not-found" };
  }
  try {
    const text = normaliseNewlines(await snapshot.readText(file));
    const parts = splitDocument(text);
    if (parts === null) {
      return { status: "no-front-matter", entry };
    }
    return {
      status: "ok",
      entry,
      fields: parseFrontMatter(text),
      body: parts.body,
      sha: snapshot.sha,
      canSave: canSave(),
    };
  } catch (error) {
    if (isGitHubError(error)) {
      return { status: "error", kind: error.kind };
    }
    throw error;
  }
};

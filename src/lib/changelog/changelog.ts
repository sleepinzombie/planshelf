/**
 * @file Reads the changelog's Markdown into releases. A release starts at a `## ` heading,
 * `## Unreleased` or `## 1.2.3 - 2026-01-31`, and holds groups of changes under `### ` headings.
 */

import { markdownLines } from "@/lib/text/lines";

/** The changes of one kind in a release. */
export type ChangeGroup = {
  /** "Added", "Improved" or "Fixed". */
  title: string;
  /** The list of changes, as Markdown. */
  body: string;
};

/** One release, or what is waiting for the next one. */
export type Release = {
  /** The version, or null for what is not released yet. */
  version: string | null;
  /** The day it was released, as `2026-01-31`, or null when it was not. */
  date: string | null;
  groups: ChangeGroup[];
};

const RELEASE = /^## (?:Unreleased|(\d+\.\d+\.\d+) - (\d{4}-\d{2}-\d{2}))\s*$/;
const GROUP = /^### (.+?)\s*$/;

/**
 * Splits the changelog into releases, newest first as the file has them.
 * @param text - The whole file. What comes before the first release is left out.
 * @returns The releases that list at least one change.
 * @example
 * parseChangelog("## 1.0.0 - 2026-01-31\n\n### Added\n\n- Search.\n");
 */
export const parseChangelog = (text: string): Release[] => {
  const releases: Release[] = [];
  let group: ChangeGroup | undefined;
  for (const line of markdownLines(text)) {
    const release = RELEASE.exec(line);
    if (release) {
      releases.push({ version: release[1] ?? null, date: release[2] ?? null, groups: [] });
      group = undefined;
      continue;
    }
    const title = GROUP.exec(line)?.[1];
    if (title !== undefined) {
      group = { title, body: "" };
      releases.at(-1)?.groups.push(group);
    } else if (group) {
      group.body += `${line}\n`;
    }
  }
  return releases.filter((release) => release.groups.length > 0);
};

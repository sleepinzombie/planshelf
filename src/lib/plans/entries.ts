/**
 * @file Turns the files of the repository into a list of entries, each with the fields a page
 * needs to show it: what kind of thing it is, which project it belongs to, and its title,
 * status, kind and dates.
 *
 * A file's place says what it is: the folder it sits in names the type, and the folder below
 * that names the project. Everything else comes from the file's own front matter, which is the
 * source of truth.
 */

import { parseFlowList, parseFrontMatter } from "./front-matter";

/** Whether an entry is a plan to carry out or a document to keep. */
export type EntryType = "plan" | "doc";

/** One plan or document. */
export type Entry = {
  /** Plan or doc, from the folder the file is in. */
  type: EntryType;
  /** The project, from the folder below that. */
  project: string;
  /** The file's path from the repository root. */
  path: string;
  /** The title from the front matter, or the file's name without `.md` when there is none. */
  title: string;
  /** The status from the front matter. Empty when it has none, and not checked against the lists. */
  status: string;
  /** The kind of a doc. Empty for a plan, or when it has none. */
  kind: string;
  /** The date the entry was started, as written. */
  created: string;
  /** The date of its last change, as written. */
  updated: string;
  /** The repositories it touches, as `owner/name`. */
  repos: string[];
  /** The path of the entry this one replaces, as written. Empty when it replaces none. */
  supersedes: string;
  /** The paths of related entries. */
  related: string[];
};

/**
 * The word for an entry's type, as a page names it.
 * @param entry - Anything with an entry's type.
 * @param entry.type - Whether it is a plan or a doc.
 * @returns "Plan" or "Doc".
 * @example
 * entryLabel({ type: "doc" }); // "Doc"
 */
export const entryLabel = (entry: { type: EntryType }): "Plan" | "Doc" =>
  entry.type === "plan" ? "Plan" : "Doc";

/**
 * The date an entry is listed and ordered by: when a plan was started, and when a doc was last
 * updated, as in the repository's own tooling.
 * @param entry - An entry, or anything with its type and dates.
 * @returns The date, as written in the file.
 * @example
 * entryDate({ type: "plan", created: "2026-01-01", updated: "2026-02-01" }); // "2026-01-01"
 */
export const entryDate = (entry: Pick<Entry, "type" | "created" | "updated">): string =>
  entry.type === "plan" ? entry.created : entry.updated;

/** The statuses a plan can have, in the order they are shown. */
export const PLAN_ORDER = ["active", "draft", "done", "abandoned"] as const;
/** The statuses a doc can have, in the order they are shown. */
export const DOC_ORDER = ["current", "outdated", "archived"] as const;
/** The kinds a doc can have. */
export const DOC_KINDS = ["write-up", "reference", "decision"] as const;

/** The statuses worth reading, which pages show unless asked for everything. */
export const SHOWN_BY_DEFAULT: ReadonlySet<string> = new Set([
  "active",
  "draft",
  "current",
  "outdated",
]);

// One level of project folder and one Markdown file below it: nothing deeper is an entry.
const ENTRY_PATH = /^(plans|docs)\/([^/]+)\/([^/]+)\.md$/;

/**
 * Tells what a path is, if it is an entry at all.
 * @param path - A file's path from the repository root.
 * @returns The type, project and file name without `.md`, or null for any other file.
 * @example
 * locateEntry("plans/example-project/2026-01-01-example.md");
 * // { type: "plan", project: "example-project", stem: "2026-01-01-example" }
 */
export const locateEntry = (
  path: string,
): { type: EntryType; project: string; stem: string } | null => {
  const match = ENTRY_PATH.exec(path);
  if (!match?.[1] || !match[2] || !match[3]) {
    return null;
  }
  return { type: match[1] === "plans" ? "plan" : "doc", project: match[2], stem: match[3] };
};

/**
 * Builds the entry for one file.
 * @param path - The file's path from the repository root.
 * @param text - The file's content.
 * @returns The entry, or null when the path is not an entry's.
 */
export const readEntry = (path: string, text: string): Entry | null => {
  const location = locateEntry(path);
  if (!location) {
    return null;
  }
  const fields = parseFrontMatter(text);
  return {
    type: location.type,
    project: location.project,
    path,
    title: fields.title || location.stem,
    status: fields.status ?? "",
    kind: fields.kind ?? "",
    created: fields.created ?? "",
    updated: fields.updated ?? "",
    repos: parseFlowList(fields.repos ?? ""),
    supersedes: fields.supersedes ?? "",
    related: parseFlowList(fields.related ?? ""),
  };
};

/**
 * Compares two strings by code unit, so the order does not depend on the locale.
 * @param a - One string.
 * @param b - Another.
 * @returns Negative, zero or positive, as `Array.prototype.sort` expects.
 */
const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Orders entries the way a listing reads best: plans before docs, then by project, then by file
 * name. The names are compared part by part, so `a-b/x.md` comes after `a/x.md`.
 * @param a - One entry.
 * @param b - Another.
 * @returns Negative, zero or positive, as `Array.prototype.sort` expects.
 */
const compareEntries = (a: Entry, b: Entry): number =>
  compareText(b.type, a.type) ||
  compareText(a.project, b.project) ||
  compareText(a.path.slice(a.path.lastIndexOf("/") + 1), b.path.slice(b.path.lastIndexOf("/") + 1));

/**
 * Builds the list of entries from the files that were read.
 * @param files - Each file's path and content. Files that are not entries are left out.
 * @returns Every entry, plans first, then by project and file name.
 * @example
 * listEntries([{ path: "docs/example/notes.md", text: "---\nstatus: current\n---\n" }]);
 */
export const listEntries = (files: readonly { path: string; text: string }[]): Entry[] =>
  files.flatMap((file) => readEntry(file.path, file.text) ?? []).sort(compareEntries);

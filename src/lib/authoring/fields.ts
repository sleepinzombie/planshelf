/**
 * @file The front matter of a plan or a doc as the app writes it: which keys each type has and in
 * what order, which values are allowed, how a new block is rendered, and how an existing block
 * is changed line by line so the lines nobody touched stay exactly as they were.
 */

import { DOC_KINDS, type EntryType } from "@/lib/catalog/entries";
import { parseFlowList, type FrontMatter } from "@/lib/catalog/front-matter";
import { INDEX_PATH } from "@/lib/catalog/index-file";
import { DOC_ORDER, PLAN_ORDER } from "@/lib/catalog/statuses";
import { isWritablePath } from "@/lib/github/write/paths";

import { KEBAB } from "./slug";

/** One thing wrong with a value the user gave. */
export type Problem = {
  /** The front matter key it is about, or an empty string when it is about the whole entry. */
  field: string;
  /** What is wrong, in words a person can act on. */
  message: string;
};

/** The keys of each type, in the order every file of that type writes them. */
export const KEY_ORDER: Record<EntryType, readonly string[]> = {
  plan: ["title", "project", "repos", "status", "created", "updated", "supersedes", "source"],
  doc: [
    "title",
    "project",
    "repos",
    "kind",
    "status",
    "created",
    "updated",
    "supersedes",
    "related",
    "source",
  ],
};

/** The keys a person may change on an existing entry. `updated` is set by the app. */
export const EDITABLE_KEYS: Record<EntryType, readonly string[]> = {
  plan: ["title", "repos", "status", "supersedes", "source"],
  doc: ["title", "repos", "kind", "status", "supersedes", "related", "source"],
};

/** The statuses of each type. */
export const STATUSES: Record<EntryType, readonly string[]> = {
  plan: PLAN_ORDER,
  doc: DOC_ORDER,
};

const REPO_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/**
 * Writes a list as a flow list.
 * @param items - The items.
 * @returns The text of the field, such as `[a, b]`.
 * @example
 * formatFlowList(["example-owner/one", "example-owner/two"]); // "[example-owner/one, example-owner/two]"
 */
export const formatFlowList = (items: readonly string[]): string => `[${items.join(", ")}]`;

/**
 * Tells whether a date is a real calendar date written as `YYYY-MM-DD`.
 * @param value - The text.
 * @returns Whether it is.
 * @example
 * isIsoDate("2026-02-30"); // false
 */
export const isIsoDate = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

// Every character that ends a line for the reader or for another tool that splits lines (the
// filing script does), and the other control characters. A tab is the one control character a value
// may hold. A value with any of these would be read back as more than one line, which is how a
// value could add a key of its own.
const LINE_OR_CONTROL = /[\u0000-\u0008\u000a-\u001f\u007f\u0085\u2028\u2029]/;

/**
 * Says what would go wrong if a value were written on a front matter line. The reader treats
 * a `#` after white space as the start of a comment and strips quotes around a value, so a value
 * that has either would not read back as written.
 * @param value - The text of one field.
 * @returns What is wrong, or null when the value is safe.
 */
const unsafe = (value: string): string | null => {
  if (LINE_OR_CONTROL.test(value)) {
    return "must be on one line, with no control characters";
  }
  if (/(^|\s)#/.test(value)) {
    return "cannot have a # after a space, because it would start a comment";
  }
  if (/^['"]|['"]$/.test(value)) {
    return "cannot start or end with a quote mark";
  }
  return null;
};

/**
 * Says what is wrong with a title, which is also written as the text of a link in the index, where
 * the index reader finds an entry's path by looking for `](`.
 * @param value - The title.
 * @returns What is wrong, or null.
 */
const titleProblem = (value: string): string | null => {
  if (value === "") {
    return "is required";
  }
  if (value.includes("](")) {
    return "cannot contain ](, because it would break the link in the index";
  }
  return value.endsWith("\\")
    ? "cannot end with a backslash, because it would break the link in the index"
    : null;
};

/**
 * Tells whether a value is the path of an entry, the same shape the app is willing to write.
 * @param value - A path from a field.
 * @returns Whether it is a plan or a doc, with no part that could mean another place.
 */
const isEntryPath = (value: string): boolean => isWritablePath(value) && value !== INDEX_PATH;

/**
 * Checks one value for the key it belongs to.
 * @param type - Plan or doc.
 * @param key - The front matter key.
 * @param value - The value, already trimmed.
 * @returns What is wrong with it, or null.
 */
const checkValue = (type: EntryType, key: string, value: string): string | null => {
  const flaw = unsafe(value);
  if (flaw) {
    return flaw;
  }
  switch (key) {
    case "title":
      return titleProblem(value);
    case "project":
      return KEBAB.test(value) ? null : "must be kebab-case";
    case "status":
      return STATUSES[type].includes(value) ? null : `must be one of ${STATUSES[type].join(", ")}`;
    case "kind":
      return (DOC_KINDS as readonly string[]).includes(value)
        ? null
        : `must be one of ${DOC_KINDS.join(", ")}`;
    case "created":
    case "updated":
      return isIsoDate(value) ? null : "must be a YYYY-MM-DD date";
    case "repos":
      return parseFlowList(value).every((repo) => REPO_NAME.test(repo))
        ? null
        : "must list repositories as owner/name";
    case "supersedes":
      return value === "" || isEntryPath(value) ? null : "must be the path of an entry";
    case "related":
      return parseFlowList(value).every(isEntryPath) ? null : "must list paths of entries";
    default:
      return null;
  }
};

/**
 * Checks the given values against the rules for an entry's type. A key the type does not have is
 * a problem too.
 * @param type - Plan or doc.
 * @param fields - The keys and values to check, which need not be every key of the entry.
 * @returns The problems, none when every value is fine.
 * @example
 * validateFields("plan", { status: "current" }); // [{ field: "status", message: "must be one of ..." }]
 */
export const validateFields = (type: EntryType, fields: FrontMatter): Problem[] => {
  const problems: Problem[] = [];
  for (const [key, raw] of Object.entries(fields)) {
    const message = KEY_ORDER[type].includes(key)
      ? checkValue(type, key, raw.trim())
      : "is not a field of this type";
    if (message) {
      problems.push({ field: key, message: `${key} ${message}` });
    }
  }
  return problems;
};

/**
 * Renders a whole new block the way `scripts/add-plan` writes one, with every key of the type in
 * order and an empty value left bare.
 * @param type - Plan or doc.
 * @param fields - The values by key. A missing key is written empty.
 * @returns The block with its `---` lines, ending in a newline.
 * @example
 * renderFrontMatter("plan", { title: "A" }); // "---\ntitle: A\nproject:\n...---\n"
 */
export const renderFrontMatter = (type: EntryType, fields: FrontMatter): string =>
  `---\n${KEY_ORDER[type].map((key) => `${key}: ${fields[key] ?? ""}`.trimEnd()).join("\n")}\n---\n`;

/**
 * Changes keys in an existing block and leaves every other line as it is, including comments,
 * unknown keys and the order they are in. A key that is not there yet goes after the nearest key
 * before it in the type's order, or before the nearest one after it.
 * @param type - Plan or doc.
 * @param lines - The lines of the block.
 * @param changes - The keys to set and their new values.
 * @returns The new lines.
 * @example
 * editLines("plan", ["title: A", "status: draft"], { status: "active" }); // ["title: A", "status: active"]
 */
export const editLines = (
  type: EntryType,
  lines: readonly string[],
  changes: FrontMatter,
): string[] => {
  const result = [...lines];
  const order = KEY_ORDER[type];
  /**
   * Finds the line a key is on, taking the last when it is repeated, as the reader does.
   * @param key - The front matter key.
   * @returns The line number, or -1.
   */
  const indexOfKey = (key: string): number =>
    result.findLastIndex((line) => line.startsWith(`${key}:`));
  for (const key of order.filter((k) => changes[k] !== undefined)) {
    const line = `${key}: ${(changes[key] ?? "").trim()}`.trimEnd();
    const at = indexOfKey(key);
    if (at !== -1) {
      result[at] = line;
      continue;
    }
    const position = order.indexOf(key);
    const before = order
      .slice(0, position)
      .reverse()
      .map(indexOfKey)
      .find((i) => i !== -1);
    const after = order
      .slice(position + 1)
      .map(indexOfKey)
      .find((i) => i !== -1);
    if (before !== undefined) {
      result.splice(before + 1, 0, line);
    } else if (after !== undefined) {
      result.splice(after, 0, line);
    } else {
      result.push(line);
    }
  }
  return result;
};

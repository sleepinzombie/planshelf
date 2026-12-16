/**
 * @file How to get from the path in a request back to a file of the repository, safely. A path in
 * the address bar is never trusted and never sent to GitHub. It is only compared with the paths
 * of files that were found in the repository, and a file is fetched by its blob SHA from the
 * match. These helpers check the shape of a path first, so nonsense is refused before anything is
 * read at all.
 */

import { README_PATH, locateEntry } from "@/lib/catalog/entries";
import { imageTypeOf } from "@/lib/catalog/image-types";

/**
 * Whether a part of a path could be anything other than one plain name.
 * @param part - One part of a path.
 * @returns Whether it is empty, a dot name, too long, or holds a slash or control character.
 */
const unsafePart = (part: string): boolean =>
  part === "" || part === "." || part === ".." || /[/\\\p{Cc}]/u.test(part) || part.length > 255;

// Git object names: 40 hex digits, or 64 for repositories that use SHA-256.
const COMMIT_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

/**
 * Turns the parts of a document page's address into the path of a file, if they could be one.
 *
 * Only the shape of an entry is accepted: a Markdown file one folder below `plans` or `docs`.
 * Parts that are empty, are `.` or `..`, or hold a slash, a backslash or a control character are
 * refused, whatever they decode to, so a part can never stand for more than one level.
 * @param segments - The parts of the path after `/view/`, already decoded.
 * @returns The path, or null when it cannot be an entry's.
 * @example
 * parseViewPath(["plans", "example-project", "a.md"]); // "plans/example-project/a.md"
 * parseViewPath(["plans", "..", "secret.md"]); // null
 */
export const parseViewPath = (segments: readonly string[]): string | null => {
  if (segments.length !== 3 || segments.some(unsafePart)) {
    return null;
  }
  const path = segments.join("/");
  return locateEntry(path) ? path : null;
};

/**
 * Turns the parts of an image address into the path of a file, if they could be one.
 *
 * Any depth is accepted, since an image can sit anywhere in the repository, but every part must
 * be one plain name and the file must be an image the app serves. The path is then only compared
 * with the files the repository lists, and never sent to GitHub.
 * @param segments - The parts of the path after the route's prefix, already decoded.
 * @returns The path, or null when it cannot be an image's.
 * @example
 * parseFilePath(["assets", "a.png"]); // "assets/a.png"
 * parseFilePath(["assets", "..", "a.png"]); // null
 * parseFilePath(["notes.html"]); // null
 */
export const parseFilePath = (segments: readonly string[]): string | null => {
  if (segments.length === 0 || segments.length > 20 || segments.some(unsafePart)) {
    return null;
  }
  const path = segments.join("/");
  return path.length <= 1024 && imageTypeOf(path) !== null ? path : null;
};

/**
 * Checks a commit SHA from a query string. It is only a first check on the shape: the history
 * pages also require the commit to be one that changed the file, so no other commit is read.
 * @param value - The value of a query parameter, if there was one.
 * @returns The SHA in lower case, or null when it is not a commit SHA.
 * @example
 * parseCommitParam("A".repeat(40)); // "a".repeat(40)
 * parseCommitParam("main"); // null
 */
export const parseCommitParam = (value: string | string[] | undefined): string | null => {
  const text = (Array.isArray(value) ? value[0] : value)?.toLowerCase();
  return text !== undefined && COMMIT_SHA.test(text) ? text : null;
};

/**
 * Checks a calendar date from a query string, written as `YYYY-MM-DD`.
 * @param value - The value of a query parameter, if there was one.
 * @returns The date, or null when it is not written that way or is not a day that exists.
 * @example
 * parseDateParam("2026-02-28"); // "2026-02-28"
 * parseDateParam("2026-02-30"); // null
 */
export const parseDateParam = (value: string | string[] | undefined): string | null => {
  const text = Array.isArray(value) ? value[0] : value;
  if (text === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return null;
  }
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(text) ? text : null;
};

/**
 * Turns the parts of a history page's address into the path of a file, if they could be one. It
 * accepts what {@link parseViewPath} does, and the README.
 * @param segments - The parts of the path after `/history/`, `/version/`, `/compare/` or `/changes/`, already
 * decoded.
 * @returns The path, or null when it cannot be one of those files.
 * @example
 * parseHistoryPath(["README.md"]); // "README.md"
 */
export const parseHistoryPath = (segments: readonly string[]): string | null =>
  segments.length === 1 && segments[0] === README_PATH ? README_PATH : parseViewPath(segments);

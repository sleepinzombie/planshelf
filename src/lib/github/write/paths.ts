/**
 * @file Decides which paths the app may write. Only a plan or a doc, which is a Markdown file one
 * level below a project folder under `plans/` or `docs/`, and the index file. Anything else, and
 * anything that could be read as a different path, is refused before a request is made.
 */

import { ENTRY_PATH } from "@/lib/catalog/entries";
import { INDEX_PATH } from "@/lib/catalog/index-file";

// A path part starts with a letter or a digit and then uses only the characters real file names
// use, so it can hold no dot-only name, no `..`, no slash, no backslash, no percent escape and
// no control character.
const PART = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const MAX_PATH_LENGTH = 200;

/**
 * Tells whether the app may write a path.
 * @param path - A path from the repository root.
 * @returns Whether it is the index file, or a plan or a doc.
 * @example
 * isWritablePath("plans/example-project/2026-01-01-example.md"); // true
 * isWritablePath("plans/../.github/workflows/ci.yml"); // false
 */
export const isWritablePath = (path: string): boolean => {
  if (path.length > MAX_PATH_LENGTH) {
    return false;
  }
  if (path === INDEX_PATH) {
    return true;
  }
  const match = ENTRY_PATH.exec(path);
  return (
    match?.[2] !== undefined && match[3] !== undefined && PART.test(match[2]) && PART.test(match[3])
  );
};

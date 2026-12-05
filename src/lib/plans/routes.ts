/**
 * @file Where plans and docs live in the app, and how to get from a request's path back to a file
 * in the repository, safely.
 *
 * A path in the address bar is never trusted and never sent to GitHub. It is only compared with
 * the paths of files that were found in the repository, and a file is fetched by its blob SHA
 * from the match. These helpers check the shape of a path first, so nonsense is refused before
 * anything is read at all.
 */

import { locateEntry } from "./entries";

/** The path of the repository's README, which the Conventions page shows. */
export const README_PATH = "README.md";

/** Where the Conventions page is. */
export const CONVENTIONS_HREF = "/conventions";

/**
 * Builds the address of a document page.
 * @param path - A file's path from the repository root.
 * @returns The address, with each part of the path encoded on its own.
 * @example
 * viewHref("plans/example-project/2026-01-01-a b.md"); // "/view/plans/example-project/2026-01-01-a%20b.md"
 */
export const viewHref = (path: string): string =>
  `/view/${path.split("/").map(encodeURIComponent).join("/")}`;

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
  /**
   * Whether a part of the path could be anything other than one plain name.
   * @param part - One part of the path.
   * @returns Whether it is empty, a dot name, too long, or holds a slash or control character.
   */
  const unsafe = (part: string): boolean =>
    part === "" || part === "." || part === ".." || /[/\\\p{Cc}]/u.test(part) || part.length > 255;
  if (segments.length !== 3 || segments.some(unsafe)) {
    return null;
  }
  const path = segments.join("/");
  return locateEntry(path) ? path : null;
};

/**
 * Builds the link to a file on GitHub, at the commit the page was read from, so it shows what
 * the page shows.
 * @param repo - The repository's owner and name, which were checked when they were read.
 * @param repo.owner - The account that owns the repository.
 * @param repo.name - The repository's name.
 * @param sha - The commit that was read.
 * @param path - A file's path from the repository root.
 * @returns The address on github.com.
 * @example
 * githubFileUrl({ owner: "example-owner", name: "example-plans" }, "abc123", "README.md");
 * // "https://github.com/example-owner/example-plans/blob/abc123/README.md"
 */
export const githubFileUrl = (
  repo: { owner: string; name: string },
  sha: string,
  path: string,
): string =>
  `https://github.com/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/blob/${encodeURIComponent(sha)}/${path.split("/").map(encodeURIComponent).join("/")}`;

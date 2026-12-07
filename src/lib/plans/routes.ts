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

/** Where the authenticated route that serves the repository's images is. */
export const FILES_PREFIX = "/api/files/";

/**
 * The kinds of file the images route serves, by extension, with the type each one is sent as.
 * The type comes from this list and never from the file, so a file cannot choose how a browser
 * treats it. Only pictures are here: nothing that is a page, a script or a style.
 */
export const IMAGE_TYPES: Readonly<Record<string, string>> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
};

/**
 * Tells what type of image a path is, from its extension.
 * @param path - A file's path.
 * @returns The type it is served as, or null when it is not an image the app serves.
 * @example
 * imageTypeOf("assets/Banner.SVG"); // "image/svg+xml"
 * imageTypeOf("notes.html"); // null
 */
export const imageTypeOf = (path: string): string | null => {
  const dot = path.lastIndexOf(".");
  const extension = dot === -1 ? "" : path.slice(dot + 1).toLowerCase();
  return Object.hasOwn(IMAGE_TYPES, extension) ? (IMAGE_TYPES[extension] ?? null) : null;
};

/**
 * Builds the address that serves an image of the repository.
 * @param path - The image's path from the repository root.
 * @returns The address, with each part of the path encoded on its own.
 * @example
 * filesHref("assets/a b.png"); // "/api/files/assets/a%20b.png"
 */
export const filesHref = (path: string): string =>
  `${FILES_PREFIX}${path.split("/").map(encodeURIComponent).join("/")}`;

/**
 * Whether a part of a path could be anything other than one plain name.
 * @param part - One part of a path.
 * @returns Whether it is empty, a dot name, too long, or holds a slash or control character.
 */
const unsafePart = (part: string): boolean =>
  part === "" || part === "." || part === ".." || /[/\\\p{Cc}]/u.test(part) || part.length > 255;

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

// Git object names: 40 hex digits, or 64 for repositories that use SHA-256.
const COMMIT_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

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
 * Turns the parts of a history page's address into the path of a file, if they could be one. It
 * accepts what {@link parseViewPath} does, and the README.
 * @param segments - The parts of the path after `/history/`, `/version/` or `/compare/`, already
 * decoded.
 * @returns The path, or null when it cannot be one of those files.
 * @example
 * parseHistoryPath(["README.md"]); // "README.md"
 */
export const parseHistoryPath = (segments: readonly string[]): string | null =>
  segments.length === 1 && segments[0] === README_PATH ? README_PATH : parseViewPath(segments);

/**
 * Builds the address of a file's history.
 * @param path - A file's path from the repository root.
 * @returns The address.
 * @example
 * historyHref("README.md"); // "/history/README.md"
 */
export const historyHref = (path: string): string =>
  `/history/${path.split("/").map(encodeURIComponent).join("/")}`;

/**
 * Builds the address of an earlier version of a file.
 * @param path - A file's path from the repository root.
 * @param commit - The SHA of a commit that changed the file.
 * @returns The address.
 * @example
 * versionHref("README.md", "a".repeat(40)); // "/version/README.md?at=aaaa..."
 */
export const versionHref = (path: string, commit: string): string =>
  `/version/${path.split("/").map(encodeURIComponent).join("/")}?at=${commit}`;

/**
 * Builds the address of the comparison of two versions of a file.
 * @param path - A file's path from the repository root.
 * @param from - The SHA of the older commit, or nothing to leave it for the page to ask.
 * @param to - The SHA of the newer commit.
 * @returns The address.
 * @example
 * compareHref("README.md", "a".repeat(40), "b".repeat(40));
 */
export const compareHref = (path: string, from: string, to: string): string =>
  `/compare/${path.split("/").map(encodeURIComponent).join("/")}?from=${from}&to=${to}`;

/**
 * Builds the address a comparison form is sent to, which adds the two commits as the query.
 * @param path - A file's path from the repository root.
 * @returns The address without a query.
 */
export const compareAction = (path: string): string =>
  `/compare/${path.split("/").map(encodeURIComponent).join("/")}`;

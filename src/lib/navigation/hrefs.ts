/**
 * @file The address of each page and route of the app, built from the path of a file. Each part
 * of a path is encoded on its own, so what a file is called can never change what an address
 * means.
 */

/** Where the Conventions page is. */
export const CONVENTIONS_HREF = "/conventions";

/** Where the Changelog page is. */
export const CHANGELOG_HREF = "/changelog";

/**
 * Builds the address of a release of the app itself on GitHub.
 * @param version - The version, without the `v`.
 * @returns The address of its release.
 * @example
 * releaseUrl("1.2.3"); // "https://github.com/sleepinzombie/planshelf/releases/tag/v1.2.3"
 */
export const releaseUrl = (version: string): string =>
  `https://github.com/sleepinzombie/planshelf/releases/tag/v${version}`;

/** The `status` value of the list that shows every entry, finished and retired ones included. */
export const ALL_STATUSES = "all";

/** The `sort` value of the list that shows the newest entries first, not grouped by project. */
export const NEWEST_FIRST = "newest";

/**
 * What an address of the list can set. An empty one means no restriction, or the usual order. The
 * `entry` is the path of the one shown beside the list.
 */
export type ListFilters = Partial<
  Record<"project" | "type" | "status" | "kind" | "sort" | "entry", string>
>;

/**
 * Builds the address of the list with some filters set.
 * @param filters - The filters to set. Empty ones are left out of the address.
 * @returns A path with a query string, or just the path when no filter is set.
 * @example
 * listHref({ project: "example", status: "active" }); // "/entries?project=example&status=active"
 */
export const listHref = (filters: ListFilters): string => {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value) {
      query.set(name, value);
    }
  }
  const text = query.toString();
  return text ? `/entries?${text}` : "/entries";
};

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
 * Builds the address that serves an image of the repository.
 * @param path - The image's path from the repository root.
 * @returns The address, with each part of the path encoded on its own.
 * @example
 * filesHref("assets/a b.png"); // "/api/files/assets/a%20b.png"
 */
export const filesHref = (path: string): string =>
  `${FILES_PREFIX}${path.split("/").map(encodeURIComponent).join("/")}`;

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

/**
 * Builds the address of the page that lists what changed in a file since an earlier version.
 * @param path - A file's path from the repository root.
 * @param since - The SHA of the commit to compare with, or nothing for the version before the
 * latest one.
 * @returns The address.
 * @example
 * changesHref("README.md"); // "/changes/README.md"
 * changesHref("README.md", "a".repeat(40)); // "/changes/README.md?since=aaaa..."
 */
export const changesHref = (path: string, since?: string): string =>
  `/changes/${path.split("/").map(encodeURIComponent).join("/")}${since ? `?since=${since}` : ""}`;

/**
 * Builds the address of the page that shows a document's log as a timeline.
 * @param path - A file's path from the repository root.
 * @returns The address.
 * @example
 * logHref("plans/example/a.md"); // "/log/plans/example/a.md"
 */
export const logHref = (path: string): string =>
  `/log/${path.split("/").map(encodeURIComponent).join("/")}`;

/**
 * Builds the address of the page that edits a plan or a doc.
 * @param path - A file's path from the repository root.
 * @returns The address.
 * @example
 * editHref("plans/example/a.md"); // "/edit/plans/example/a.md"
 */
export const editHref = (path: string): string =>
  `/edit/${path.split("/").map(encodeURIComponent).join("/")}`;

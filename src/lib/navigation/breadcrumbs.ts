/**
 * @file Works out the trail of links shown in the header (project, then file, then the kind of page)
 * from the address of the page, and which sidebar link a page belongs under. Both read only the
 * address, so they need no repository access and never trust it: a part is shown as text and the
 * links they build use the app's own helpers.
 */

import { listHref, CONVENTIONS_HREF, viewHref } from "./hrefs";
import { README_PATH } from "@/lib/catalog/entries";

/** One step of the trail. The last one is the page itself and has no link. */
export type Crumb = {
  /** What is shown. */
  label: string;
  /** Where it goes, or undefined for the current page. */
  href?: string;
};

/** The pages that sit directly under the app, with the name each is shown as. */
const TOP_LEVEL: Readonly<Record<string, string>> = {
  "": "Dashboard",
  entries: "List",
  new: "New plan or doc",
  search: "Search",
  drift: "Drift",
  conventions: "Conventions",
  settings: "Settings",
  changelog: "Changelog",
};

/** The pages about one file, with the name each is shown as. */
const FILE_PAGES: Readonly<Record<string, string>> = {
  view: "Read",
  log: "Log",
  history: "History",
  version: "Earlier version",
  compare: "Compare",
  changes: "Changes",
  edit: "Edit",
};

/**
 * Decodes one part of an address, leaving it as it was when it is not valid.
 * @param part - A part of a path, possibly percent-encoded.
 * @returns The decoded text.
 */
const decode = (part: string): string => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

/**
 * Builds the trail for a page.
 * @param pathname - The page's path, as the browser has it.
 * @returns The steps from the broadest to the page itself. An address the app has no page for
 * gives a trail of just the dashboard.
 * @example
 * breadcrumbs("/view/plans/example-project/a.md");
 * // [{ label: "example-project", href: "/entries?project=example-project" }, { label: "a.md" }]
 */
export const breadcrumbs = (pathname: string): Crumb[] => {
  const parts = pathname.split("/").filter((part) => part !== "");
  const [first = "", ...rest] = parts;
  const top = TOP_LEVEL[first];
  if (top !== undefined && rest.length === 0) {
    return [{ label: top }];
  }
  const kind = FILE_PAGES[first];
  if (kind === undefined || rest.length === 0) {
    return [{ label: TOP_LEVEL[""] ?? "Dashboard", href: "/" }];
  }
  const segments = rest.map(decode);
  const path = segments.join("/");
  const page = first === "view" ? [] : [{ label: kind }];
  if (path === README_PATH) {
    return [
      { label: "Conventions", href: CONVENTIONS_HREF },
      ...(first === "view" ? [] : [{ label: kind }]),
    ];
  }
  const [, project = "", file = ""] = segments;
  if (segments.length !== 3 || project === "" || file === "") {
    return [{ label: TOP_LEVEL[""] ?? "Dashboard", href: "/" }];
  }
  return [
    { label: project, href: listHref({ project }) },
    first === "view" ? { label: file } : { label: file, href: viewHref(path) },
    ...page,
  ];
};

/**
 * Finds the page one step up from a page, which is where Back goes when the reader has no earlier
 * page of the app to go back to. It is the step before the page's own in the breadcrumbs, so the
 * two never disagree. A page with only itself in its trail, such as the list, is under the
 * dashboard, and the dashboard has nothing above it.
 * @param pathname - The page's path.
 * @returns The parent page's name and address, or null for the dashboard.
 * @example
 * parentOf("/history/plans/example-project/a.md");
 * // { label: "a.md", href: "/view/plans/example-project/a.md" }
 * parentOf("/entries"); // { label: "Dashboard", href: "/" }
 * parentOf("/"); // null
 */
export const parentOf = (pathname: string): Required<Crumb> | null => {
  const trail = breadcrumbs(pathname);
  const before = trail[trail.length - 2];
  if (before?.href !== undefined) {
    return { label: before.label, href: before.href };
  }
  return pathname === "/" || pathname === "" ? null : { label: "Dashboard", href: "/" };
};

/**
 * Tells which project a page belongs to, so its link in the sidebar can be marked.
 * @param pathname - The page's path.
 * @param params - The page's query.
 * @returns The project's name, or null when the page belongs to none.
 * @example
 * projectOf("/entries", new URLSearchParams("project=example")); // "example"
 */
export const projectOf = (pathname: string, params: URLSearchParams): string | null => {
  if (pathname === "/entries") {
    return params.get("project");
  }
  const [first = "", , project] = pathname.split("/").filter((part) => part !== "");
  return FILE_PAGES[first] !== undefined && project !== undefined ? decode(project) : null;
};

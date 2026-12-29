/**
 * @file What the command palette shows: the pages of the app, and the plans and docs a search found,
 * shaped for a script on the page. A result carries only what the palette displays and where it
 * goes, never a token or the text of a file beyond a short snippet, which is shown as text.
 */

import type { Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { CHANGELOG_HREF, CONVENTIONS_HREF, viewHref } from "@/lib/navigation/hrefs";
import { parseQuery, type SearchResult } from "@/lib/catalog/search";

/** How many results the palette lists. The search page lists more. */
const PALETTE_RESULTS = 8;

/** A plan or doc in the palette. */
export type PaletteEntry = {
  /** The entry's title. */
  title: string;
  /** The project it belongs to. */
  project: string;
  /** Plan or doc. */
  type: Entry["type"];
  /** Its status as written, and whether its type can have it. */
  status: string;
  known: boolean;
  /** Where its page is. */
  href: string;
  /** A short piece of its text around the first match, or its summary when none is in the text, as plain text. Null when it has neither. */
  snippet: string | null;
};

/** What the search route answers. */
export type PaletteResponse = {
  /** The best matches. */
  results: PaletteEntry[];
  /** How many matched in all, which may be more than were listed. */
  total: number;
};

/** A page of the app the palette can go to. */
export type PalettePage = {
  /** What it is called. */
  label: string;
  /** Where it is. */
  href: string;
};

/** The pages of the app: the ones the sidebar lists, in its order, then the ones in the account menu. */
export const PALETTE_PAGES: readonly PalettePage[] = [
  { label: "Dashboard", href: "/" },
  { label: "List", href: "/entries" },
  { label: "New", href: "/new" },
  { label: "Conventions", href: CONVENTIONS_HREF },
  { label: "Drift", href: "/drift" },
  { label: "Settings", href: "/settings" },
  { label: "Changelog", href: CHANGELOG_HREF },
];

/**
 * Shapes the results of a search for the palette.
 * @param results - What the search found, best first.
 * @returns At most {@link PALETTE_RESULTS} entries and how many matched.
 * @example
 * toPaletteResponse(await searchEntries(snapshot, entries, parseQuery("retry")));
 */
export const toPaletteResponse = (results: readonly SearchResult[]): PaletteResponse => ({
  total: results.length,
  results: results.slice(0, PALETTE_RESULTS).map(({ entry, snippet }) => ({
    title: entry.title,
    project: entry.project,
    type: entry.type,
    status: entry.status,
    known: hasKnownStatus(entry),
    href: viewHref(entry.path),
    snippet: snippet?.map((segment) => segment.text).join("") ?? null,
  })),
});

/**
 * Picks the pages that match what was typed.
 * @param query - The text typed so far.
 * @returns Every page when nothing is typed, otherwise the pages whose name holds it, ignoring case.
 * @example
 * matchingPages("dr"); // [{ label: "Drift", href: "/drift" }]
 */
export const matchingPages = (query: string): readonly PalettePage[] => {
  const needle = query.trim().toLowerCase();
  return needle === ""
    ? PALETTE_PAGES
    : PALETTE_PAGES.filter((page) => page.label.toLowerCase().includes(needle));
};

/** What one row of the palette's list stands for. */
export type PaletteRowContent =
  | { kind: "page"; label: string }
  | { kind: "entry"; entry: PaletteEntry }
  | { kind: "all"; query: string };

/** One row the arrow keys can land on. */
export type PaletteRowData = {
  /** A stable key for the list. */
  key: string;
  /** Where the row goes. */
  href: string;
  /** What the row says. */
  content: PaletteRowContent;
};

/**
 * Builds the rows of the palette's list: the pages that match what was typed, the plans and docs
 * a search found, and, once something is typed, a last row that leads to the search page.
 * @param query - The text typed so far.
 * @param results - The plans and docs the search found for it, or none while it has not answered.
 * @returns The rows, in the order the arrow keys move through them.
 * @example
 * paletteRows("", []).map((row) => row.key); // ["page:/", "page:/entries", ...]
 */
export const paletteRows = (query: string, results: readonly PaletteEntry[]): PaletteRowData[] => {
  const searching = parseQuery(query).length > 0;
  const pages = searching ? matchingPages(query) : PALETTE_PAGES;
  return [
    ...pages.map((page): PaletteRowData => ({
      key: `page:${page.href}`,
      href: page.href,
      content: { kind: "page", label: page.label },
    })),
    ...(searching ? results : []).map((entry): PaletteRowData => ({
      key: `entry:${entry.href}`,
      href: entry.href,
      content: { kind: "entry", entry },
    })),
    ...(searching
      ? [
          {
            key: "all",
            href: `/search?q=${encodeURIComponent(query.trim())}`,
            content: { kind: "all", query: query.trim() },
          } satisfies PaletteRowData,
        ]
      : []),
  ];
};

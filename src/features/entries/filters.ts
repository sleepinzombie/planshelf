/**
 * @file The filters of the entry list, read from the query string and applied to the entries.
 * Filters live in the URL, so a filtered view can be linked and survives a reload. Nothing in a
 * query string is trusted: a value is cut to a sensible length and only ever compared with the
 * entries' own fields, so an unknown value matches nothing instead of failing.
 */

import { entryDate, type Entry, type EntryType } from "@/lib/catalog/entries";
import { ALL_STATUSES, NEWEST_FIRST } from "@/lib/navigation/hrefs";
import { parseViewPath } from "@/lib/navigation/paths";
import { DOC_ORDER, PLAN_ORDER, SHOWN_BY_DEFAULT, hasKnownStatus } from "@/lib/catalog/statuses";

const MAX_VALUE_LENGTH = 100;

/**
 * Takes one value out of a query parameter, which may be given more than once.
 * @param value - The parameter as Next.js hands it over.
 * @returns The first value, trimmed and cut to a sensible length, or empty text.
 */
const single = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim().slice(0, MAX_VALUE_LENGTH);

/**
 * Whether an entry matches the status filter. Without one, the statuses worth reading are shown,
 * and so is anything with a status nobody knows, because hiding it would hide the mistake.
 * @param entry - An entry.
 * @param status - The status filter.
 * @returns Whether the entry passes it.
 */
const matchesStatus = (entry: Entry, status: string): boolean => {
  if (status === ALL_STATUSES) {
    return true;
  }
  if (status === "") {
    return SHOWN_BY_DEFAULT.has(entry.status) || !hasKnownStatus(entry);
  }
  return entry.status === status;
};

/**
 * The rank of a status within its type's list, so the list reads active first.
 * @param entry - An entry.
 * @returns The rank. Unknown statuses come last.
 */
const statusRank = (entry: Entry): number => {
  const order = (entry.type === "plan" ? PLAN_ORDER : DOC_ORDER) as readonly string[];
  const index = order.indexOf(entry.status);
  return index === -1 ? order.length : index;
};

/** What the list is narrowed to. An empty text means "no restriction". */
export type Filters = {
  /** The project's name. */
  project: string;
  /** Plans or docs. */
  type: "" | EntryType;
  /** A status, `all` for every status, or empty for the statuses worth reading. */
  status: string;
  /** A doc kind. */
  kind: string;
  /** The newest first, or empty for the usual order, grouped by project. */
  sort: "" | typeof NEWEST_FIRST;
};

/** Query parameters as Next.js hands them to a page. */
export type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Reads the filters from a page's query parameters.
 * @param params - The query parameters.
 * @returns The filters. A type that is neither `plan` nor `doc` is ignored, and so is an unknown order.
 * @example
 * parseFilters({ project: "example", status: ["active", "draft"] });
 * // { project: "example", type: "", status: "active", kind: "", sort: "" }
 */
export const parseFilters = (params: SearchParams): Filters => {
  const type = single(params.type);
  return {
    project: single(params.project),
    type: type === "plan" || type === "doc" ? type : "",
    status: single(params.status),
    kind: single(params.kind),
    sort: single(params.sort) === NEWEST_FIRST ? NEWEST_FIRST : "",
  };
};

/**
 * Reads which entry the page's query parameters ask to see beside the list.
 * @param params - The query parameters.
 * @returns The path, or null when there is none or it cannot be an entry's.
 * @example
 * parseChosen({ entry: "plans/example/a.md" }); // "plans/example/a.md"
 */
export const parseChosen = (params: SearchParams): string | null =>
  typeof params.entry === "string" ? parseViewPath(params.entry.split("/")) : null;

/**
 * Narrows the entries to the ones that pass every filter.
 * @param entries - Every entry.
 * @param filters - The filters.
 * @returns The entries that match, in their original order.
 * @example
 * applyFilters(entries, parseFilters({ type: "plan", status: "active" }));
 */
export const applyFilters = (entries: readonly Entry[], filters: Filters): Entry[] =>
  entries.filter(
    (entry) =>
      (filters.project === "" || entry.project === filters.project) &&
      (filters.type === "" || entry.type === filters.type) &&
      (filters.kind === "" || entry.kind === filters.kind) &&
      matchesStatus(entry, filters.status),
  );

/**
 * Compares two texts by their characters, so the order is the same on every machine.
 * @param a - The first text.
 * @param b - The second text.
 * @returns A negative number, zero or a positive one, as `sort` expects.
 */
const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Orders entries for the list: by project, plans before docs, the most useful status first, then
 * the newest first. A plan's date is when it was started and a doc's is its last update.
 * @param entries - The entries to order.
 * @param sort - `newest` to order by the date alone, with entries that have none last.
 * @returns A new, ordered list.
 */
export const sortForList = (entries: readonly Entry[], sort: Filters["sort"] = ""): Entry[] =>
  [...entries].sort((a, b) => {
    const byDate = compare(entryDate(b), entryDate(a)) || compare(a.path, b.path);
    return sort === NEWEST_FIRST
      ? byDate
      : compare(a.project, b.project) ||
          (a.type === b.type ? 0 : a.type === "plan" ? -1 : 1) ||
          statusRank(a) - statusRank(b) ||
          byDate;
  });

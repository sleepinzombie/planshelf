/**
 * @file The filters of the entry list, read from the query string and applied to the entries.
 *
 * Filters live in the URL, so a filtered view can be linked and survives a reload. Nothing in a
 * query string is trusted: a value is cut to a sensible length and only ever compared with the
 * entries' own fields, so an unknown value matches nothing instead of failing.
 */

import { DOC_ORDER, PLAN_ORDER, SHOWN_BY_DEFAULT, type Entry, type EntryType } from "./entries";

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
};

/** The `status` value that shows every entry, finished and retired ones included. */
export const ALL_STATUSES = "all";

/** Query parameters as Next.js hands them to a page. */
export type SearchParams = Record<string, string | string[] | undefined>;

const MAX_VALUE_LENGTH = 100;

/**
 * Takes one value out of a query parameter, which may be given more than once.
 * @param value - The parameter as Next.js hands it over.
 * @returns The first value, trimmed and cut to a sensible length, or empty text.
 */
const single = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim().slice(0, MAX_VALUE_LENGTH);

/**
 * Reads the filters from a page's query parameters.
 * @param params - The query parameters.
 * @returns The filters. A type that is neither `plan` nor `doc` is ignored.
 * @example
 * parseFilters({ project: "example", status: ["active", "draft"] });
 * // { project: "example", type: "", status: "active", kind: "" }
 */
export const parseFilters = (params: SearchParams): Filters => {
  const type = single(params.type);
  return {
    project: single(params.project),
    type: type === "plan" || type === "doc" ? type : "",
    status: single(params.status),
    kind: single(params.kind),
  };
};

/**
 * Whether an entry's status is one its type can have. A plan that says `current`, or an entry
 * with no status at all, is not.
 * @param entry - An entry.
 * @returns Whether its status is a known one for its type.
 */
export const hasKnownStatus = (entry: Entry): boolean =>
  (entry.type === "plan"
    ? (PLAN_ORDER as readonly string[])
    : (DOC_ORDER as readonly string[])
  ).includes(entry.status);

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
 * Builds the link to the list with some filters set.
 * @param filters - The filters to set. Empty ones are left out of the link.
 * @returns A path with a query string, or just the path when no filter is set.
 * @example
 * listHref({ project: "example", status: "active" }); // "/entries?project=example&status=active"
 */
export const listHref = (filters: Partial<Filters>): string => {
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
 * The rank of a status within its type's list, so the list reads active first.
 * @param entry - An entry.
 * @returns The rank. Unknown statuses come last.
 */
const statusRank = (entry: Entry): number => {
  const order = (entry.type === "plan" ? PLAN_ORDER : DOC_ORDER) as readonly string[];
  const index = order.indexOf(entry.status);
  return index === -1 ? order.length : index;
};

/**
 * Orders entries for the list: by project, plans before docs, the most useful status first, then
 * the newest first. A plan's date is when it was started and a doc's is its last update, as in
 * the repository's own tooling.
 * @param entries - The entries to order.
 * @returns A new, ordered list.
 */
export const sortForList = (entries: readonly Entry[]): Entry[] =>
  [...entries].sort((a, b) => {
    const dateA = a.type === "plan" ? a.created : a.updated;
    const dateB = b.type === "plan" ? b.created : b.updated;
    return (
      (a.project < b.project ? -1 : a.project > b.project ? 1 : 0) ||
      (a.type === b.type ? 0 : a.type === "plan" ? -1 : 1) ||
      statusRank(a) - statusRank(b) ||
      (dateA < dateB ? 1 : dateA > dateB ? -1 : 0) ||
      (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
    );
  });

/**
 * @file What the entry list shows, worked out from the entries and the filters in the address:
 * the entries that pass, how many finished or retired ones are left out, the projects and statuses
 * the form offers, and the chips for the filters that are set. It has no markup, so it can be
 * tested on its own.
 */

import { type Entry } from "@/lib/catalog/entries";
import { DOC_ORDER, PLAN_ORDER } from "@/lib/catalog/statuses";
import { ALL_STATUSES, listHref } from "@/lib/navigation/hrefs";

import { applyFilters, sortForList, type Filters } from "./filters";

/** A filter that is set, with the address of the list without it. */
export type FilterChip = {
  /** What the chip says, such as `Status: active`. */
  label: string;
  /** The address of the list with this one filter removed. */
  without: string;
};

/** Everything the list needs to draw itself. */
export type ListView = {
  /** The entries that pass the filters, in the order the list shows them. */
  shown: Entry[];
  /** How many finished or retired entries the default status filter leaves out. */
  hidden: number;
  /** The projects the form offers, in alphabetical order. */
  projects: string[];
  /** Statuses the files use that no plan or doc can have, so an entry with a mistake can be found. */
  unusual: string[];
  /** The filters that are set. */
  chips: FilterChip[];
};

/**
 * Describes the filters that are set, each with the address of the list without it, so a chip
 * removes exactly one filter. The default status filter is not a chip, since it is not a choice.
 * @param filters - The filters from the query string.
 * @returns The chips, in the order of the form.
 */
export const activeFilters = (filters: Filters): FilterChip[] =>
  (
    [
      ["Project", "project"],
      ["Type", "type"],
      ["Status", "status"],
      ["Kind", "kind"],
    ] as const
  )
    .filter(([, name]) => filters[name] !== "")
    .map(([label, name]) => ({
      label: `${label}: ${filters[name] === ALL_STATUSES ? "all" : filters[name]}`,
      without: listHref({ ...filters, [name]: "" }),
    }));

/**
 * Works out what the list shows.
 * @param entries - Every entry in the repository.
 * @param filters - The filters from the query string.
 * @returns The entries to list and what the form and the chips offer.
 * @example
 * listView(entries, parseFilters({ type: "plan" })).shown.length;
 */
export const listView = (entries: readonly Entry[], filters: Filters): ListView => {
  const shown = sortForList(applyFilters(entries, filters), filters.sort);
  // Without a status filter, finished and retired entries are left out. Say how many, so nobody
  // wonders where an entry went, and say nothing when none are.
  const hidden =
    filters.status === ""
      ? applyFilters(entries, { ...filters, status: ALL_STATUSES }).length - shown.length
      : 0;
  const projects = [...new Set(entries.map((entry) => entry.project))].sort();
  // Any status a file uses is offered, so an entry with a mistake in it can be found.
  const known = new Set<string>([...PLAN_ORDER, ...DOC_ORDER]);
  const unusual = [...new Set(entries.map((entry) => entry.status))]
    .filter((status) => status !== "" && !known.has(status))
    .sort();
  return { shown, hidden, projects, unusual, chips: activeFilters(filters) };
};

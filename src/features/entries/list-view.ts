/**
 * @file What the entry list shows, worked out from the entries and the filters in the address: the
 * entries that pass, in groups, how many finished or retired ones are left out, the tabs with their
 * counts and the choices the other filters offer. It has no markup, so it can be tested on its own.
 */

import { DOC_KINDS, type Entry } from "@/lib/catalog/entries";
import { DOC_ORDER, PLAN_ORDER } from "@/lib/catalog/statuses";
import { ALL_STATUSES, listHref } from "@/lib/navigation/hrefs";

import { applyFilters, sortForList, type Filters } from "./filters";

/** One tab, which shows the entries with one status, or with several. */
export type StatusTab = {
  /** The status the tab sets: empty for the ones worth reading, and `all` for every one. */
  status: string;
  /** How many entries it shows with the other filters as they are. */
  count: number;
  /** Whether it is the one being shown. */
  current: boolean;
  /** The list with this status and the other filters as they are. */
  href: string;
};

/** Entries shown together. */
export type EntryGroup = {
  /** The project they are in, or null when the list is not grouped. */
  project: string | null;
  /** The entries, in the order the list shows them. */
  entries: Entry[];
};

/** Everything the list needs to draw itself. */
export type ListView = {
  /** How many entries pass the filters. */
  shown: number;
  /** The entries that pass the filters. Empty when none does. */
  groups: EntryGroup[];
  /** How many finished or retired entries the default status filter leaves out. */
  hidden: number;
  /** The tabs that have entries, and the one being shown. */
  tabs: StatusTab[];
  /** Every project of the repository, in alphabetical order. */
  projects: string[];
  /** The kinds a doc can have. */
  kinds: string[];
};

/**
 * Makes the tabs. A status with no entries is left out, unless it is the one being shown, so the
 * reader always sees where they are. A status that no plan or doc can have gets a tab too, so an
 * entry with a mistake in it can be found.
 * @param entries - Every entry in the repository.
 * @param filters - The filters from the query string.
 * @returns The tabs, with the ones that show several statuses first.
 */
const tabsOf = (entries: readonly Entry[], filters: Filters): StatusTab[] => {
  const known = [...PLAN_ORDER, ...DOC_ORDER] as string[];
  const unusual = [...new Set([...entries.map((entry) => entry.status), filters.status])]
    .filter((status) => status !== "" && status !== ALL_STATUSES && !known.includes(status))
    .sort();
  return ["", ALL_STATUSES, ...known, ...unusual]
    .map((status) => ({
      status,
      count: applyFilters(entries, { ...filters, status }).length,
      current: status === filters.status,
      href: listHref({ ...filters, status }),
    }))
    .filter((tab) => tab.count > 0 || tab.current || tab.status === "");
};

/**
 * Puts ordered entries in groups. They are grouped by project only when the list shows several and
 * is in the usual order, which has each project's entries next to each other.
 * @param entries - The entries, in the order to show them.
 * @param filters - The filters from the query string.
 * @returns The groups, or none for no entries.
 */
const groupsOf = (entries: Entry[], filters: Filters): EntryGroup[] => {
  if (entries.length === 0) {
    return [];
  }
  if (filters.sort !== "" || filters.project !== "") {
    return [{ project: null, entries }];
  }
  return [...new Set(entries.map((entry) => entry.project))].map((project) => ({
    project,
    entries: entries.filter((entry) => entry.project === project),
  }));
};

/**
 * Works out what the list shows.
 * @param entries - Every entry in the repository.
 * @param filters - The filters from the query string.
 * @returns The entries to list and what the tabs and the filters offer.
 * @example
 * listView(entries, parseFilters({ type: "plan" })).shown;
 */
export const listView = (entries: readonly Entry[], filters: Filters): ListView => {
  const passing = sortForList(applyFilters(entries, filters), filters.sort);
  // Without a status filter, finished and retired entries are left out. Say how many, so nobody
  // wonders where an entry went, and say nothing when none are.
  const hidden =
    filters.status === ""
      ? applyFilters(entries, { ...filters, status: ALL_STATUSES }).length - passing.length
      : 0;
  return {
    shown: passing.length,
    groups: groupsOf(passing, filters),
    hidden,
    tabs: tabsOf(entries, filters),
    projects: [...new Set(entries.map((entry) => entry.project))].sort(),
    kinds: [...DOC_KINDS],
  };
};

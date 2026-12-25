/**
 * @file The pages that are about the whole repository for the README's screenshots: the dashboard, the
 * list, the history of a file and the comparison of two of its versions, and the settings.
 */

import { createElement } from "react";

import { Dashboard } from "@/features/dashboard/dashboard";
import { EntryList } from "@/features/entries/entry-list";
import { parseFilters } from "@/features/entries/filters";
import { DiffView } from "@/features/history/diff-view/diff-view";
import { HistoryList } from "@/features/history/history-list";
import { SettingsView } from "@/features/settings/settings-view";

import { activity } from "../fixtures/dashboard";
import { DOCUMENT } from "../fixtures/documents";
import { commits, diffRows } from "../fixtures/history";
import { catalog, entries } from "../fixtures/repository";
import { framed } from "./frame";

/**
 * Makes the pages that are about the whole repository.
 * @returns The HTML of each page, by its name.
 */
export const browsePages = (): Record<string, string> => ({
  dashboard: framed(createElement(Dashboard, { catalog, activity }), { path: "/" }),
  compare: framed(
    createElement(DiffView, {
      title: "Retry policy for webhooks",
      path: DOCUMENT,
      from: commits[2]!,
      to: commits[0]!,
      rows: diffRows,
      added: 4,
      removed: 2,
      layout: "split",
    }),
    { path: `/compare/${DOCUMENT}` },
  ),
  list: framed(
    createElement(EntryList, {
      entries,
      filters: parseFilters({ project: "billing-service", status: "all" }),
    }),
    { path: "/entries", query: "project=billing-service&status=all", collapsed: true },
  ),
  history: framed(
    createElement(HistoryList, {
      title: "Retry policy for webhooks",
      path: DOCUMENT,
      commits,
      currentHref: `/view/${DOCUMENT}`,
    }),
    { path: `/history/${DOCUMENT}` },
  ),
  settings: framed(createElement(SettingsView, { theme: undefined, lookupOn: false }), {
    path: "/settings",
  }),
  "settings-lookup-on": framed(createElement(SettingsView, { theme: undefined, lookupOn: true }), {
    path: "/settings",
  }),
});

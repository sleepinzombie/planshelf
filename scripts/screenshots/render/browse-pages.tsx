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
import { RefreshControl } from "@/components/shell/refresh-control";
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
  settings: framed(
    createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "off" }),
    { path: "/settings" },
  ),
  "settings-lookup-on": framed(
    createElement(SettingsView, { theme: undefined, lookupOn: true, watchMode: "off" }),
    { path: "/settings" },
  ),
  "new-changes": framed(
    createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "dot" }),
    {
      path: "/settings",
      refresh: createElement(RefreshControl, {
        pending: false,
        marked: true,
        /**
         * Does nothing, because nothing is pressed in a picture.
         * @returns Nothing.
         */
        onRefresh: () => undefined,
      }),
    },
    // The guide to the intervals is folded away, so it is opened for its picture.
  ).replace('<details class="text-sm">', '<details class="text-sm" open="">'),
});

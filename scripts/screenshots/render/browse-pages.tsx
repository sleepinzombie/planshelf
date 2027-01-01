/**
 * @file The pages that are about the whole repository for the README's screenshots: the dashboard, the
 * list, the history of a file and the comparison of two of its versions, the settings, the changelog
 * the open account menu, the page for an unknown address and the public home page.
 */

import { createElement, Fragment, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import NotFound from "@/app/(plain)/not-found";
import { SitePage } from "@/features/site/site-page";
import { ChangelogView } from "@/features/changelog/changelog-view";
import { appVersion, loadChangelog } from "@/lib/changelog/load";
import { Dashboard } from "@/features/dashboard/dashboard";
import { EntryList } from "@/features/entries/entry-list";
import { DocumentTabs, type DocumentPage } from "@/features/document/document-tabs";
import { parseFilters } from "@/features/entries/filters";
import { EntryPreview } from "@/features/entries/preview/entry-preview";
import { DiffView } from "@/features/history/diff-view/diff-view";
import { HistoryList } from "@/features/history/history-list";
import { NO_REPO } from "@/lib/markdown/context";
import { RefreshControl } from "@/components/shell/refresh-control";
import { SettingsView } from "@/features/settings/settings-view";

import { activity } from "../fixtures/dashboard";
import { DOCUMENT, loggedDocumentText } from "../fixtures/documents";
import { commits, diffRows } from "../fixtures/history";
import { catalog, entries, titles } from "../fixtures/repository";
import { framed } from "./frame";
import { ShareCard } from "./share-card";

/**
 * Puts the sample document's tabs above one of its pages, as the app's page does.
 * @param page - The page's content.
 * @param current - The tab the page is, if it is one.
 * @returns The tabs and the page.
 */
const tabbed = (page: ReactElement, current?: DocumentPage): ReactElement =>
  createElement(
    Fragment,
    null,
    createElement(DocumentTabs, {
      path: DOCUMENT,
      githubUrl: "https://github.com/example/plans/blob/main/example.md",
      current,
      log: true,
      editable: true,
    }),
    page,
  );

/**
 * Makes the list, with the preview of an entry beside it and without.
 * @returns The HTML of each page, by its name.
 */
const listPages = (): Record<string, string> => ({
  list: framed(
    createElement(EntryList, {
      entries,
      filters: parseFilters({}),
      chosen: DOCUMENT,
      preview: createElement(EntryPreview, {
        entry: entries.find((entry) => entry.path === DOCUMENT)!,
        text: loggedDocumentText,
        titles,
        context: NO_REPO,
      }),
    }),
    { path: "/entries", collapsed: true },
  ),
  "list-newest": framed(
    createElement(EntryList, {
      entries,
      filters: parseFilters({ type: "plan", status: "all", sort: "newest" }),
    }),
    { path: "/entries", query: "type=plan&status=all&sort=newest" },
  ),
});

/**
 * Makes the public home page.
 * @returns The HTML of the page.
 */
const sitePage = (): string => renderToStaticMarkup(createElement(SitePage));

/**
 * Makes the pages that are about the whole repository.
 * @returns The HTML of each page, by its name.
 */
export const browsePages = (): Record<string, string> => ({
  dashboard: framed(createElement(Dashboard, { catalog, activity }), { path: "/" }),
  // An unknown address has no sidebar or header around it.
  "not-found": renderToStaticMarkup(createElement(NotFound)),
  // The public home page, with the positioned wrapper its layout puts around it.
  home: sitePage(),
  // The menu is a popover that nothing opens in a picture, so it is shown where it would be.
  "home-menu": sitePage().replace(
    'popover="auto"',
    'style="position:fixed;inset:0;display:flex;z-index:60"',
  ),
  // The picture for shared links. The committed copy is `src/features/site/share.png`.
  "home-share": renderToStaticMarkup(createElement(ShareCard)),
  compare: framed(
    tabbed(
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
    ),
    { path: `/compare/${DOCUMENT}` },
  ),
  ...listPages(),
  history: framed(
    tabbed(
      createElement(HistoryList, {
        title: "Retry policy for webhooks",
        path: DOCUMENT,
        commits,
        currentHref: `/view/${DOCUMENT}`,
      }),
      "history",
    ),
    { path: `/history/${DOCUMENT}` },
  ),
  settings: framed(
    createElement(SettingsView, {
      theme: undefined,
      lookupOn: false,
      watchMode: "off",
      version: appVersion(),
    }),
    { path: "/settings" },
  ),
  changelog: framed(
    createElement(ChangelogView, { releases: loadChangelog(), version: appVersion() }),
    { path: "/changelog" },
  ),
  // The menu is a popover that a script places, so for its picture it is shown where it would be.
  // The sidebar's own shift would hold a fixed menu inside it, where it is cut off, so that goes too.
  "account-menu": framed(createElement(Dashboard, { catalog, activity }), { path: "/" })
    .replace("lg:translate-x-0", "")
    .replace('popover="auto"', 'style="position:fixed;left:0.75rem;bottom:4rem;z-index:60"'),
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

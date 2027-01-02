/**
 * @file The pages about a document's earlier versions for the screenshots: its history, what changed since
 * one of them, and the comparison of two. Each has the document's tabs, as the app's page does.
 */

import { createElement, Fragment, type ReactElement } from "react";

import { DocumentTabs, type DocumentPage } from "@/features/document/document-tabs";
import { ChangesView } from "@/features/history/changes-view/changes-view";
import { DiffView } from "@/features/history/diff-view/diff-view";
import { HistoryList } from "@/features/history/history-list";
import { compareSections } from "@/features/history/section-changes";

import { DOCUMENT } from "../fixtures/documents";
import { commits, diffRows } from "../fixtures/history";
import { entries } from "../fixtures/repository";
import { framed } from "./frame";

/** What every one of these pages says about the sample document. */
const ABOUT = { title: "Retry policy for webhooks", entry: entries[0]!, path: DOCUMENT };

/**
 * Puts the sample document's tabs above one of its pages.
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
 * Makes the pages about the sample document's earlier versions.
 * @returns The HTML of each page, by its name.
 */
export const historyPages = (): Record<string, string> => ({
  compare: framed(
    tabbed(
      createElement(DiffView, {
        ...ABOUT,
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
  changes: framed(
    tabbed(
      createElement(ChangesView, {
        ...ABOUT,
        commits,
        latest: commits[0]!,
        since: commits[1]!,
        beforeFirst: false,
        date: null,
        comparison: compareSections(
          "## Approach\n\nRetry for up to a week.\n",
          "## Approach\n\nThe delay is capped at an hour.\n\n## Giving up\n\nAfter 24 hours the event is marked failed.\n",
        ),
      }),
      "changes",
    ),
    { path: `/changes/${DOCUMENT}` },
  ),
  history: framed(
    tabbed(
      createElement(HistoryList, { ...ABOUT, commits, currentHref: `/view/${DOCUMENT}` }),
      "history",
    ),
    { path: `/history/${DOCUMENT}` },
  ),
});

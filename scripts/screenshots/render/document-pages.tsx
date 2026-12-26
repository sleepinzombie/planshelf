/**
 * @file The pages that show one document for the README's screenshots: the reader, the reader with a
 * log, the diagrams, the log, and the list of the pull requests and issues a document mentions.
 */

import { createElement, type ReactElement } from "react";

import { DocumentView } from "@/features/document/document-view";
import { LogView } from "@/features/document/log-view";
import { ReferencedLinks } from "@/features/document/referenced-links";
import { NO_REPO } from "@/lib/markdown/context";

import { diagramsText } from "../diagrams";
import { DOCUMENT, documentText, logEntries, loggedDocumentText } from "../fixtures/documents";
import { entries, titles } from "../fixtures/repository";
import { framed } from "./frame";

const GITHUB_URL = "https://github.com/example/plans/blob/main/example.md";

/**
 * Makes the reader's content for a text.
 * @param title - The title the page shows.
 * @param text - The document, as a file.
 * @param entry - Whether the document is the sample entry, which has details, or none.
 * @returns The page's content.
 */
const reader = (title: string, text: string, entry: boolean): ReactElement =>
  createElement(DocumentView, {
    title,
    entry: entry ? (entries[0] ?? null) : null,
    path: DOCUMENT,
    text,
    titles,
    githubUrl: GITHUB_URL,
    context: NO_REPO,
    historyHref: `/history/${DOCUMENT}`,
  });

/**
 * Makes the list of mentioned pull requests and issues, with what GitHub said about each: one row
 * for every state, and two that GitHub did not answer for, one of them with the marker read from the
 * log.
 * @returns The page's HTML, with the list opened.
 */
const referenceDetails = (): string => {
  const rows = [1, 2, 3, 4, 5, 6, 7].map((number) => ({
    reference: { repo: "example-owner/example-repo", number },
    count: number === 1 ? 3 : 1,
    first: "2026-12-01",
    last: number === 1 ? "2026-12-14" : "2026-12-01",
    merged: number === 6,
  }));
  const states = [
    [1, "Retry failed webhook deliveries", "open"],
    [2, "Rework the delivery queue", "draft"],
    [3, "Fix the leak in the signing cache", "merged"],
    [4, "Drop the legacy export endpoint", "closed"],
    [5, "Support a second signing key", "not-planned"],
  ] as const;
  const details = new Map(
    states.map(([number, title, state]) => [
      `example-owner/example-repo#${number}`,
      { title, state },
    ]),
  );
  return framed(createElement(ReferencedLinks, { rows, details }), {
    path: `/view/${DOCUMENT}`,
  }).replace("<details ", "<details open ");
};

/**
 * Makes the pages that show one document.
 * @returns The HTML of each page, by its name.
 */
export const documentPages = (): Record<string, string> => {
  const viewPath = { path: `/view/${DOCUMENT}` };
  const readerLog = framed(reader("Retry policy for webhooks", loggedDocumentText, true), viewPath);
  return {
    reader: framed(reader("Retry policy for webhooks", documentText, true), viewPath),
    "reader-log": readerLog,
    diagrams: framed(reader("Webhook delivery diagrams", diagramsText, false), viewPath),
    log: framed(
      createElement(LogView, {
        title: "Retry policy for webhooks",
        entry: entries[0] ?? null,
        path: DOCUMENT,
        titles,
        githubUrl: GITHUB_URL,
        context: NO_REPO,
        historyHref: `/history/${DOCUMENT}`,
        entries: logEntries,
      }),
      { path: `/log/${DOCUMENT}` },
    ),
    // Nothing runs in the picture, so the list is opened in the markup to show what is inside it.
    references: readerLog.replace(
      /<details (?=[^>]*><summary[^>]*>Pull requests and issues mentioned)/,
      "<details open ",
    ),
    "reference-details": referenceDetails(),
  };
};

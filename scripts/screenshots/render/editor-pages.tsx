/**
 * @file The editor's page and the New page for the README's screenshots, with the preview filled in
 * as the server would fill it a moment after the page opened, and the reviews that follow a press of
 * Review.
 */

import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { renderMarkdown } from "@/components/markdown/markdown";
import { EditorView } from "@/features/editor/editor-view";
import { FailureNotice } from "@/features/editor/failure-notice";
import { NewView } from "@/features/editor/new-view";
import { ReviewPanel } from "@/features/editor/review-panel";
import { splitDocument } from "@/lib/authoring/document";
import { templateFor } from "@/lib/authoring/templates";
import { parseFrontMatter } from "@/lib/catalog/front-matter";
import { summarise } from "@/lib/catalog/summary";
import { diffLines, withContext } from "@/lib/diff/diff";

import { DOCUMENT, documentText } from "../fixtures/documents";
import { entries } from "../fixtures/repository";
import { framed } from "./frame";

/**
 * Makes the editor's page for the sample document, with the preview filled in as the server would
 * have filled it a moment after the page opened.
 * @param extra - What to put below the form, such as a review or a notice.
 * @returns The page's content.
 */
export const editorPage = (extra: ReactElement[] = []): ReactElement => {
  const parts = splitDocument(documentText);
  const preview = renderToStaticMarkup(renderMarkdown(documentText).content);
  const editor = renderToStaticMarkup(
    createElement(EditorView, {
      entry: entries[0]!,
      fields: { ...parseFrontMatter(documentText), repos: "[example-owner/example-repo]" },
      body: parts?.body ?? "",
      sha: "a".repeat(40),
      canSave: true,
    }),
  ).replace(/<p class="text-sm text-muted">The preview appears here\.<\/p>/, preview);
  return createElement(
    "div",
    { className: "flex flex-col gap-6" },
    createElement("div", { dangerouslySetInnerHTML: { __html: editor } }),
    ...extra,
  );
};

/**
 * Does nothing, as nothing is typed into the picture.
 */
const ignore = (): void => undefined;

/**
 * Makes the editor with a conflict notice and a review of an edit that finishes the plan.
 * @returns The page's content.
 */
export const editorReview = (): ReactElement => {
  const edited = documentText.replace(
    "status: active\n---",
    "status: done\nupdated: 2026-12-21\n---",
  );
  const lines = diffLines(documentText, edited) ?? [];
  const diff = {
    path: DOCUMENT,
    rows: withContext(lines),
    added: lines.filter((line) => line.type === "add").length,
    removed: lines.filter((line) => line.type === "remove").length,
    tooLarge: false,
  };
  return editorPage([
    createElement(FailureNotice, {
      state: { status: "failed", reason: "conflict", problems: [], findings: [] },
      reopen: { href: `/edit/${DOCUMENT}`, label: "Open the latest version" },
      history: `/history/${DOCUMENT}`,
    }),
    createElement(ReviewPanel, {
      state: {
        status: "review",
        diffs: [diff],
        warnings: ["line 31: email address j***@corp.test"],
        defaultMessage: "Update Retry policy for webhooks",
      },
      message: "",
      onMessage: ignore,
    }),
  ]);
};

/**
 * Makes the New page for the sample projects, with the preview filled in as the server would have
 * filled it a moment after the page opened.
 * @param extra - What to put below the form, such as a review.
 * @param paneHeight - The class that sets the height of the two panes. A picture that shows what is
 * below them uses a shorter one, because the window is tall and a share of it would push that out.
 * @returns The page's content.
 */
export const newPage = (extra: ReactElement[] = [], paneHeight = "h-[70vh]"): ReactElement => {
  const preview = renderToStaticMarkup(
    renderMarkdown(`---\n\n---\n${templateFor("plan", "")}`).content,
  );
  const page = renderToStaticMarkup(
    createElement(NewView, {
      sha: "a".repeat(40),
      projects: summarise(entries).map((project) => project.project),
      choices: entries.map(({ path, title, type, status }) => ({ path, title, type, status })),
      today: "2026-12-21",
      canSave: true,
    }),
  )
    .replace(/<p class="text-sm text-muted">The preview appears here\.<\/p>/, preview)
    .replaceAll("h-[70vh]", paneHeight);
  return createElement(
    "div",
    { className: "flex flex-col gap-6" },
    createElement("div", { dangerouslySetInnerHTML: { __html: page } }),
    ...extra,
  );
};

/**
 * Makes the New page with the review of a plan that replaces another: the new file, the index and the
 * older plan's change.
 * @returns The page's content.
 */
export const newReview = (): ReactElement => {
  const created = "plans/billing-service/2026-12-21-webhook-signing.md";
  const file = `---\ntitle: Webhook signing\nproject: billing-service\nrepos: [acme/billing-api]\nstatus: draft\ncreated: 2026-12-21\nupdated: 2026-12-21\nsupersedes: ${DOCUMENT}\nsource:\n---\n\n# Webhook signing\n\n${templateFor("plan", "")}`;
  const row =
    "| ![draft](https://img.shields.io/badge/-draft-6E7781) | 2026-12-21 | 2026-12-21 | [Webhook signing](plans/billing-service/2026-12-21-webhook-signing.md) |";
  const oldRow =
    "| ![active](https://img.shields.io/badge/-active-2EA043) | 2026-02-03 | 2026-02-14 | [Retry policy for webhooks](plans/billing-service/2026-02-03-webhook-retry-policy.md) |";
  const header = "| Status | Created | Updated | Plan |\n| --- | --- | --- | --- |";
  /**
   * Builds what the review shows for one file.
   * @param path - The file's path.
   * @param before - Its text now.
   * @param after - Its text after the save.
   * @returns The lines that change.
   */
  const shown = (path: string, before: string, after: string) => {
    const lines = diffLines(before, after) ?? [];
    return {
      path,
      rows: withContext(lines),
      added: lines.filter((line) => line.type === "add").length,
      removed: lines.filter((line) => line.type === "remove").length,
      tooLarge: false,
    };
  };
  const retired = documentText.replace(
    "status: active\n---",
    "status: abandoned\nupdated: 2026-12-21\n---",
  );
  return newPage(
    [
      createElement(ReviewPanel, {
        state: {
          status: "review",
          diffs: [
            shown(created, "", file),
            shown(
              "INDEX.md",
              `## billing-service\n\n${header}\n${oldRow}\n`,
              `## billing-service\n\n${header}\n${row}\n${oldRow.replace("![active](https://img.shields.io/badge/-active-2EA043)", "![abandoned](https://img.shields.io/badge/-abandoned-lightgrey)").replace("2026-02-14", "2026-12-21")}\n`,
            ),
            shown(DOCUMENT, documentText, retired),
          ],
          warnings: [],
          defaultMessage: "Add billing-service plan: Webhook signing",
        },
        message: "",
        onMessage: ignore,
      }),
    ],
    "h-[22rem]",
  );
};

/**
 * Makes the pages of the editor and of the New page.
 * @returns The HTML of each page, by its name.
 */
export const editorPages = (): Record<string, string> => ({
  new: framed(newPage(), { path: "/new" }),
  "new-review": framed(newReview(), { path: "/new" }),
  editor: framed(editorPage(), { path: `/edit/${DOCUMENT}` }),
  "editor-review": framed(editorReview(), { path: `/edit/${DOCUMENT}` }),
});

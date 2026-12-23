/**
 * @file Renders the pages of the README's screenshots to static HTML files, using the app's own
 * components and the made-up content in `fixtures.ts`. It runs under Vitest, which gives it the app's
 * import alias and a stand-in for `server-only`, and is started by `scripts/screenshots/run.mjs`,
 * which needs a built app first because it links the built stylesheet and fonts.
 *
 * The pages are written into the build's chunk folder, so the stylesheet's relative font addresses
 * resolve and the screenshots use the same typeface as the app.
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The page the render pretends to be on, and its query, read by the components that follow the address.
const where = vi.hoisted(() => ({ path: "/", query: "" }));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  /**
   * The address of the page being rendered.
   * @returns The path.
   */
  usePathname: () => where.path,
  /**
   * The query of the page being rendered.
   * @returns The query, as a search parameters object.
   */
  useSearchParams: () => new URLSearchParams(where.query),
  /**
   * A router that goes nowhere.
   * @returns The router.
   */
  useRouter: () => ({
    /**
     * Does nothing.
     * @returns Nothing.
     */
    push: () => undefined,
    /**
     * Does nothing.
     * @returns Nothing.
     */
    back: () => undefined,
    /**
     * Does nothing.
     * @returns Nothing.
     */
    forward: () => undefined,
  }),
}));

// The editor's actions run on the server and nothing runs in the picture, so they are stand-ins.
vi.mock("@/features/editor/edit-action", () => ({
  /**
   * A stand-in for the action that reviews and saves.
   * @returns The idle state.
   */
  editEntry: async () => ({ status: "idle" }),
}));
vi.mock("@/features/editor/create-action", () => ({
  /**
   * A stand-in for the action that reviews and saves a new entry.
   * @returns The idle state.
   */
  createEntry: async () => ({ status: "idle" }),
}));
vi.mock("@/features/editor/preview-action", () => ({
  /**
   * A stand-in for the action that renders the preview.
   * @returns Nothing.
   */
  previewMarkdown: async () => null,
}));

import { AppFrame } from "@/components/shell/app-frame";
import { CommandPalette } from "@/components/shell/command-palette/command-palette";
import { ProjectLinks, Sidebar } from "@/components/shell/sidebar/sidebar";
import { SidebarToggle } from "@/components/shell/sidebar/sidebar-toggle";
import { renderMarkdown } from "@/components/markdown/markdown";
import { Dashboard } from "@/features/dashboard/dashboard";
import { ReferencedLinks } from "@/features/document/referenced-links";
import { SettingsView } from "@/features/settings/settings-view";
import { DocumentView } from "@/features/document/document-view";
import { LogView } from "@/features/document/log-view";
import { EditorView } from "@/features/editor/editor-view";
import { FailureNotice } from "@/features/editor/failure-notice";
import { NewView } from "@/features/editor/new-view";
import { ReviewPanel } from "@/features/editor/review-panel";
import { EntryList } from "@/features/entries/entry-list";
import { parseFilters } from "@/features/entries/filters";
import { DiffView } from "@/features/history/diff-view/diff-view";
import { HistoryList } from "@/features/history/history-list";
import { splitDocument } from "@/lib/authoring/document";
import { templateFor } from "@/lib/authoring/templates";
import { parseFrontMatter } from "@/lib/catalog/front-matter";
import { summarise } from "@/lib/catalog/summary";
import { diffLines, withContext } from "@/lib/diff/diff";
import { NO_REPO } from "@/lib/markdown/context";

import { diagramsText, withDiagrams } from "./diagrams";
import {
  activity,
  catalog,
  commits,
  diffRows,
  documentText,
  entries,
  logEntries,
  loggedDocumentText,
  titles,
} from "./fixtures";

const CHUNKS = path.join(".next", "static", "chunks");

/** The sample document's path, which the reader and the comparison are about. */
const DOCUMENT = "plans/billing-service/2026-02-03-webhook-retry-policy.md";

/**
 * Finds the built stylesheets and the two classes that set the font variables. The build splits the
 * styles over several files, and the page needs all of them.
 * @returns The stylesheets' file names, and the class names for the sans and the mono font.
 */
const builtAssets = (): { css: string[]; fonts: string } => {
  const css = readdirSync(CHUNKS).filter((name) => name.endsWith(".css"));
  const text = css.map((name) => readFileSync(path.join(CHUNKS, name), "utf8")).join("\n");
  const sans = /\.([\w-]+)\{--font-geist-sans:/.exec(text)?.[1];
  const mono = /\.([\w-]+)\{--font-geist-mono:/.exec(text)?.[1];
  if (!sans || !mono || css.length === 0 || !text.includes(".markdown-body")) {
    throw new Error("Build the app first: the stylesheets or their font classes were not found.");
  }
  return { css, fonts: `${sans} ${mono}` };
};

/**
 * Renders a page inside the app's frame, with the made-up projects in the sidebar.
 * @param page - The page's content.
 * @param options - Where the page is and how the frame looks.
 * @param options.path - The page's address.
 * @param options.query - The page's query string, without the question mark.
 * @param options.collapsed - Whether the sidebar is a rail of icons.
 * @returns The HTML of the frame and the page.
 */
const framed = (
  page: ReactElement,
  options: { path: string; query?: string; collapsed?: boolean },
): string => {
  where.path = options.path;
  where.query = options.query ?? "";
  const projects = summarise(entries);
  const sidebar = createElement(Sidebar, {
    login: "example-user",
    toggle: createElement(SidebarToggle),
  });
  const frameProps = { collapsed: options.collapsed, sidebar, children: page };
  const html = renderToStaticMarkup(
    createElement("div", null, createElement(AppFrame, frameProps), createElement(CommandPalette)),
  );
  // The project list reads the repository, so the render shows its placeholder. Swap in the real
  // links, made from the same component, so the sidebar looks as it does when the list has loaded.
  const placeholder =
    /<div role="status" aria-label="Reading the projects"[^>]*>(?:<div[^>]*><\/div>)+<\/div>/;
  expect(html).toMatch(placeholder);
  return html.replace(placeholder, renderToStaticMarkup(createElement(ProjectLinks, { projects })));
};

/**
 * Wraps a frame in a complete document, in one colour scheme.
 * @param body - The HTML of the page.
 * @param theme - The colour scheme.
 * @param assets - The built stylesheets and font classes.
 * @param assets.css - The stylesheets' file names.
 * @param assets.fonts - The classes that set the font variables.
 * @returns The document.
 */
const pageDocument = (
  body: string,
  theme: "light" | "dark",
  assets: { css: string[]; fonts: string },
): string =>
  `<!doctype html><html lang="en" data-theme="${theme}" class="${assets.fonts} h-full antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${assets.css.map((name) => `<link rel="stylesheet" href="${name}">`).join("")}</head><body class="min-h-full flex flex-col">${body}</body></html>`;

/**
 * Makes the editor's page for the sample document, with the preview filled in as the server would
 * have filled it a moment after the page opened.
 * @param extra - What to put below the form, such as a review or a notice.
 * @returns The page's content.
 */
const editorPage = (extra: ReactElement[] = []): ReactElement => {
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
const editorReview = (): ReactElement => {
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
const newPage = (extra: ReactElement[] = [], paneHeight = "h-[70vh]"): ReactElement => {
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
const newReview = (): ReactElement => {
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

describe("README screenshots", () => {
  it("renders every page, in light and dark", async () => {
    const assets = builtAssets();
    const pages: Record<string, string> = {
      dashboard: framed(createElement(Dashboard, { catalog, activity }), { path: "/" }),
      reader: framed(
        createElement(DocumentView, {
          title: "Retry policy for webhooks",
          entry: entries[0] ?? null,
          path: DOCUMENT,
          text: documentText,
          titles,
          githubUrl: "https://github.com/example/plans/blob/main/example.md",
          context: NO_REPO,
          historyHref: `/history/${DOCUMENT}`,
        }),
        { path: `/view/${DOCUMENT}` },
      ),
      "reader-log": framed(
        createElement(DocumentView, {
          title: "Retry policy for webhooks",
          entry: entries[0] ?? null,
          path: DOCUMENT,
          text: loggedDocumentText,
          titles,
          githubUrl: "https://github.com/example/plans/blob/main/example.md",
          context: NO_REPO,
          historyHref: `/history/${DOCUMENT}`,
        }),
        { path: `/view/${DOCUMENT}` },
      ),
      diagrams: framed(
        createElement(DocumentView, {
          title: "Webhook delivery diagrams",
          entry: null,
          path: DOCUMENT,
          text: diagramsText,
          titles,
          githubUrl: "https://github.com/example/plans/blob/main/example.md",
          context: NO_REPO,
          historyHref: `/history/${DOCUMENT}`,
        }),
        { path: `/view/${DOCUMENT}` },
      ),
      log: framed(
        createElement(LogView, {
          title: "Retry policy for webhooks",
          entry: entries[0] ?? null,
          path: DOCUMENT,
          titles,
          githubUrl: "https://github.com/example/plans/blob/main/example.md",
          context: NO_REPO,
          historyHref: `/history/${DOCUMENT}`,
          entries: logEntries,
        }),
        { path: `/log/${DOCUMENT}` },
      ),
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
      new: framed(newPage(), { path: "/new" }),
      "new-review": framed(newReview(), { path: "/new" }),
      editor: framed(editorPage(), { path: `/edit/${DOCUMENT}` }),
      "editor-review": framed(editorReview(), { path: `/edit/${DOCUMENT}` }),
      settings: framed(createElement(SettingsView, { theme: undefined, lookupOn: false }), {
        path: "/settings",
      }),
      "settings-lookup-on": framed(
        createElement(SettingsView, { theme: undefined, lookupOn: true }),
        { path: "/settings" },
      ),
    };
    // Nothing runs in the picture, so the list is opened in the markup to show what is inside it.
    pages.references = (pages["reader-log"] ?? "").replace(
      /<details (?=[^>]*><summary[^>]*>Pull requests and issues mentioned)/,
      "<details open ",
    );
    // The same list with what GitHub said about each reference, one row for every state and two that
    // GitHub did not answer for, one of them with the marker read from the log.
    const detailRows = [1, 2, 3, 4, 5, 6, 7].map((number) => ({
      reference: { repo: "example-owner/example-repo", number },
      count: number === 1 ? 3 : 1,
      first: "2026-12-01",
      last: number === 1 ? "2026-12-14" : "2026-12-01",
      merged: number === 6,
    }));
    pages["reference-details"] = framed(
      createElement(ReferencedLinks, {
        rows: detailRows,
        details: new Map(
          (
            [
              [1, "Retry failed webhook deliveries", "open"],
              [2, "Rework the delivery queue", "draft"],
              [3, "Fix the leak in the signing cache", "merged"],
              [4, "Drop the legacy export endpoint", "closed"],
              [5, "Support a second signing key", "not-planned"],
            ] as const
          ).map(([number, title, state]) => [
            `example-owner/example-repo#${number}`,
            { title, state },
          ]),
        ),
      }),
      { path: `/view/${DOCUMENT}` },
    ).replace("<details ", "<details open ");
    for (const [name, body] of Object.entries(pages)) {
      for (const theme of ["light", "dark"] as const) {
        writeFileSync(
          path.join(CHUNKS, `shot-${name}-${theme}.html`),
          pageDocument(
            name === "diagrams" ? await withDiagrams(body, theme === "dark") : body,
            theme,
            assets,
          ),
        );
      }
    }
  });
});

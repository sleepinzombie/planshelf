/**
 * @file Tests for the editor as the server renders it: the fields a person may change, what is shown
 * as text, the notice for each failure and the review. The page has no DOM environment, so
 * behaviour in a browser is checked by hand.
 */

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { entry } from "@/test/entries";
import { hasLink, html } from "@/test/render";

vi.mock("./edit-action", () => ({
  /**
   * A made-up action.
   * @returns The idle state.
   */
  editEntry: async () => ({ status: "idle" }),
}));
vi.mock("./preview-action", () => ({
  /**
   * A made-up preview.
   * @returns Nothing.
   */
  previewMarkdown: async () => null,
}));

import { FAILURE_MESSAGES } from "./failure-messages";
import { FailureNotice } from "./failure-notice";
import { EditorView } from "./editor-view";
import { ReviewPanel } from "./review-panel";

const PLAN = entry("plans/alpha/2026-03-01-third.md", "title: Third <b>plan</b>", "status: active");
const FIELDS = { title: "Third <b>plan</b>", status: "active", repos: "[a/b]", source: "" };

/**
 * Renders the editor for the made-up plan.
 * @param over - What differs.
 * @returns The HTML.
 */
const view = (over: Partial<Parameters<typeof EditorView>[0]> = {}): string =>
  html(
    createElement(EditorView, {
      entry: PLAN,
      fields: FIELDS,
      body: "\n# Third\n",
      sha: "a".repeat(40),
      canSave: true,
      ...over,
    }),
  );

describe("EditorView", () => {
  it("offers the fields a plan may change and none it may not", () => {
    const out = view();
    for (const name of ["title", "status", "repos", "supersedes", "source"]) {
      expect(out).toContain(`name="fm.${name}"`);
    }
    for (const name of ["kind", "related", "project", "created", "updated"]) {
      expect(out).not.toContain(`name="fm.${name}"`);
    }
  });

  it("explains each field, only the ones the type has, and says Replaces changes nothing else", () => {
    const plan = view();
    expect(plan).toContain("What each field does");
    expect(plan).toContain("does not mark the older entry abandoned or archived");
    expect(plan).not.toContain("Paths of other plans or docs that go with this one");
    const doc = entry("docs/alpha/notes.md", "title: Notes", "status: current", "kind: reference");
    expect(view({ entry: doc, fields: { title: "Notes" } })).toContain(
      "Paths of other plans or docs",
    );
  });

  it("offers a doc's kind and related entries", () => {
    const doc = entry("docs/alpha/notes.md", "title: Notes", "status: current", "kind: reference");
    const out = view({
      entry: doc,
      fields: { title: "Notes", status: "current", kind: "reference" },
    });
    expect(out).toContain('name="fm.kind"');
    expect(out).toContain('name="fm.related"');
    expect(out).toContain('<option value="outdated">');
  });

  it("carries the path and the commit it was read at, and the text, in the form", () => {
    const out = view();
    expect(out).toContain(
      '<input type="hidden" name="path" value="plans/alpha/2026-03-01-third.md"/>',
    );
    expect(out).toContain(`name="base" value="${"a".repeat(40)}"`);
    expect(out).toMatch(/<textarea[^>]*name="body"[^>]*>\n\n# Third\n<\/textarea>/);
  });

  it("shows what comes from the file as text, never as markup", () => {
    const out = view();
    expect(out).not.toContain("<b>plan</b>");
    expect(out).toContain("Third &lt;b&gt;plan&lt;/b&gt;");
    expect(out).toContain("Edit: Third &lt;b&gt;plan&lt;/b&gt;");
  });

  it("keeps a status the type does not have as a choice, so opening the editor changes nothing", () => {
    const out = view({ fields: { ...FIELDS, status: "wip" } });
    expect(out).toContain('<option value="wip" selected="">wip</option>');
  });

  it("keeps the buttons and a note on its state in a bar that sticks to the bottom", () => {
    const out = view();
    expect(out).toMatch(/class="sticky bottom-0[^"]*"/);
    expect(out).toContain("No changes yet.");
  });

  it("has a Cancel link back to the document and a review button, and no save button yet", () => {
    const out = view();
    expect(hasLink(out, "/view/plans/alpha/2026-03-01-third.md", "Cancel")).toBe(true);
    expect(out).toMatch(/<button(?=[^>]*name="intent")(?=[^>]*value="review")/);
    expect(out).not.toContain('value="save"');
  });

  it("says saving is off and disables the review when the settings are not in place", () => {
    const out = view({ canSave: false });
    expect(out).toContain("Saving is switched off on this deployment");
    expect(out).toMatch(/<button(?=[^>]*disabled="")(?=[^>]*value="review")/);
  });
});

describe("FailureNotice", () => {
  /**
   * Renders the notice for a failure.
   * @param reason - Why the save did not go ahead.
   * @param problems - What is wrong with the values.
   * @param findings - What a scan found.
   * @returns The HTML.
   */
  const failed = (
    reason: keyof typeof FAILURE_MESSAGES,
    problems: string[] = [],
    findings: string[] = [],
  ) =>
    html(
      createElement(FailureNotice, {
        state: { status: "failed", reason, problems, findings },
        reopen: { href: `/edit/${PLAN.path}`, label: "Open the latest version" },
        history: `/history/${PLAN.path}`,
      }),
    );

  it("has a message for every reason, and says the text is kept when a save may be retried", () => {
    for (const [reason, message] of Object.entries(FAILURE_MESSAGES)) {
      expect(failed(reason as keyof typeof FAILURE_MESSAGES)).toContain(message.title);
    }
    expect(failed("unavailable")).toContain("Your text is still here");
  });

  it("lists problems and findings as text", () => {
    const out = failed(
      "invalid",
      ["status must be <b>one</b>"],
      ["line 4: GitHub token: ghp_...(40 chars)"],
    );
    expect(out).toContain("status must be &lt;b&gt;one&lt;/b&gt;");
    expect(out).toContain("line 4: GitHub token: ghp_...(40 chars)");
  });

  it("opens the latest version and the history in a new tab after a conflict", () => {
    const out = failed("conflict");
    expect(out).toMatch(
      /<a(?=[^>]*href="\/edit\/plans\/alpha\/2026-03-01-third.md")(?=[^>]*target="_blank")(?=[^>]*rel="noopener")/,
    );
    expect(out).toContain('href="/history/plans/alpha/2026-03-01-third.md"');
  });

  it("leaves out the history link when there is no file yet", () => {
    const out = html(
      createElement(FailureNotice, {
        state: { status: "failed", reason: "conflict", problems: [], findings: [] },
        reopen: { href: "/new", label: "Start again from the latest" },
      }),
    );
    expect(out).toContain("Start again from the latest");
    expect(out).not.toContain("history");
  });

  it("links to sign in again, in a new tab, when the token ran out", () => {
    expect(failed("unauthorized")).toMatch(
      /<a(?=[^>]*href="\/auth\/login")(?=[^>]*target="_blank")/,
    );
    expect(failed("rate-limited")).not.toContain("/auth/login");
  });
});

describe("ReviewPanel", () => {
  const state = {
    status: "review" as const,
    diffs: [
      {
        path: PLAN.path,
        rows: [
          { type: "remove" as const, text: "old <i>line</i>", oldNo: 1, newNo: null },
          { type: "add" as const, text: "new line", oldNo: null, newNo: 1 },
        ],
        added: 1,
        removed: 1,
        tooLarge: false,
      },
      { path: "INDEX.md", rows: [], added: 0, removed: 0, tooLarge: true },
    ],
    warnings: ["line 3: email address a***@b.test"],
    defaultMessage: "Update Third plan",
  };
  /**
   * Does nothing, as the message field is not typed into here.
   * @returns Nothing.
   */
  const ignore = (): void => undefined;
  /**
   * Renders the review.
   * @param message - The commit message the user wrote.
   * @returns The HTML.
   */
  const panel = (message = "") =>
    html(createElement(ReviewPanel, { state, message, onMessage: ignore }));

  it("shows each file's changes as text, with counts, and says when a file is too large", () => {
    const out = panel();
    expect(out).toContain("+1 −1");
    expect(out).toContain("old &lt;i&gt;line&lt;/i&gt;");
    expect(out).not.toContain("<i>line</i>");
    expect(out).toContain("too large to show the changes");
  });

  it("lists the warnings and offers the default message as the placeholder", () => {
    const out = panel();
    expect(out).toContain("line 3: email address a***@b.test");
    expect(out).toContain('placeholder="Update Third plan"');
    expect(panel("Reword it")).toContain('value="Reword it"');
  });
});

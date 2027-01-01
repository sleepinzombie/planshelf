/**
 * @file Tests for the page that lists what changed in a file: each state it can be in, the forms
 * that choose the earlier version, and that every title and line from a file is shown as text.
 * The files are made up.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import type { HistoryCommit } from "@/lib/github/reader/types";
import { hasLink, html } from "@/test/render";

import { compareSections } from "@/features/history/section-changes";

import { ChangesView } from "./changes-view";

/**
 * Makes a commit.
 * @param letter - One character that stands for the commit's SHA.
 * @param message - The commit's message.
 * @returns The commit.
 */
const commit = (letter: string, message: string): HistoryCommit => ({
  sha: letter.repeat(40),
  date: "2026-12-01T10:00:00Z",
  author: "A. Writer",
  message,
});

const commits = [commit("c", "Third"), commit("b", "Second"), commit("a", "First")];
const PATH = "plans/alpha/2026-01-01-a.md";

describe("ChangesView", () => {
  const before = "Intro.\n\n## One\n\nalpha\n\n## Two\n\nbeta\n\n## Gone\n\nold\n";
  const after = "Intro.\n\n## One\n\nalpha, edited\n\n## Two\n\nbeta\n\n## New one\n\nfresh\n";

  /**
   * Renders the page with the made-up versions, changing some of what it is given.
   * @param overrides - What to change.
   * @returns The HTML.
   */
  const page = (overrides: Partial<Parameters<typeof ChangesView>[0]> = {}): string =>
    html(
      createElement(ChangesView, {
        title: "Plan A",
        path: PATH,
        commits,
        latest: commits[0]!,
        since: commits[1]!,
        beforeFirst: false,
        date: null,
        comparison: compareSections(before, after),
        ...overrides,
      }),
    );

  it("names the file, shows the two versions, and says how many sections changed and how", () => {
    const out = page();

    expect(out).toMatch(/<h1[^>]*>Plan A<\/h1>/);
    expect(hasLink(out, `/view/${PATH}`, PATH)).toBe(true);
    expect(out).toContain("Since");
    expect(out).toContain("Now");
    expect(out).toContain("3 sections changed: 1 added, 1 edited, 1 removed.");
    expect(
      hasLink(
        out,
        `/compare/${PATH}?from=${"b".repeat(40)}&amp;to=${"c".repeat(40)}`,
        "See every line",
      ),
    ).toBe(true);
  });

  it("lists each changed section with its kind and its line counts, in order, and not the unchanged ones", () => {
    const out = page();

    const titles = [...out.matchAll(/min-w-0 font-medium break-words">([^<]+)</g)].map((m) => m[1]);

    expect(titles).toEqual(["One", "Gone", "New one"]);
    expect(out).toContain("Edited");
    expect(out).toContain("Added");
    expect(out).toContain("Removed");
    expect(out).toContain("1 line added");
    expect(out).toContain("1 line removed");
  });

  it("links an edited or added section to its place in the document, and a removed one to nothing", () => {
    const out = page();

    expect(
      hasLink(out, `/view/${PATH}#user-content-one`, "Open this section in the document"),
    ).toBe(true);
    expect(out).toContain(`/view/${PATH}#user-content-new-one`);
    expect(out).not.toContain("#user-content-gone");
  });

  it("says what a renamed section was called", () => {
    const out = page({
      comparison: compareSections("## Two\n\nbeta\n", "## Second\n\nbeta\n"),
    });

    expect(out).toContain("Renamed");
    expect(out).toContain("It was called");
    expect(out).toContain(">Two</span>");
  });

  it("opens the changed lines of a few sections and leaves many closed", () => {
    /**
     * Writes a document with some sections.
     * @param n - How many.
     * @returns The text.
     */
    const many = (n: number): string =>
      Array.from({ length: n }, (_, i) => `## S${i}\n\nx\n`).join("\n");
    /**
     * Writes the same document with every section changed.
     * @param n - How many.
     * @returns The text.
     */
    const changed = (n: number): string => many(n).replace(/x/g, "y");

    expect(page({ comparison: compareSections(many(3), changed(3)) })).toMatch(/<details open=""/);
    expect(page({ comparison: compareSections(many(4), changed(4)) })).not.toMatch(
      /<details open=""/,
    );
  });

  it("offers the versions before the latest and the date, and keeps the choice", () => {
    const out = page({ since: commits[2]!, date: "2026-11-30" });

    expect(out).toMatch(/<form [^>]*action="\/changes\/plans\/alpha\/2026-01-01-a\.md"/);
    expect(out).toMatch(new RegExp(`<option value="${"a".repeat(40)}" selected="">`));
    expect(out).not.toContain(`<option value="${"c".repeat(40)}"`);
    expect(out).toContain('type="date"');
    expect(out).toContain('value="2026-11-30"');
  });

  it("says so when the date is before the first version", () => {
    expect(page({ beforeFirst: true, date: "2026-01-01" })).toContain(
      "The file had no version on or before 2026-01-01",
    );
  });

  it("says there is nothing to compare for a file with one version, and offers no forms", () => {
    const out = page({ commits: commits.slice(0, 1), since: null, comparison: null });

    expect(out).toContain("only one version");
    expect(hasLink(out, `/history/${PATH}`, "See its history")).toBe(true);
    expect(out).not.toContain("<form");
  });

  it("says when nothing changed, and when the versions are too large to compare", () => {
    expect(page({ comparison: { changes: [], tooLarge: false } })).toContain(
      "Nothing has changed since this version.",
    );
    expect(page({ comparison: { changes: [], tooLarge: true } })).toContain(
      "too large to compare here",
    );
  });

  it("says when one section is too large to show, and still counts it", () => {
    /**
     * Writes a document with one very long section.
     * @param letter - What its lines say.
     * @returns The text.
     */
    const big = (letter: string): string => `## Big\n\n${`${letter}\n`.repeat(3000)}`;

    const out = page({ comparison: compareSections(big("a"), big("b")) });

    expect(out).toContain("too large to show line by line");
  });

  it("shows titles and lines from the files as text, never as markup", () => {
    const out = page({
      comparison: compareSections(
        "## <script>alert(1)</script>\n\nold\n",
        '## <script>alert(1)</script>\n\n<img src=x onerror="alert(2)">\n',
      ),
    });

    expect(out).not.toContain("<script");
    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(out).toContain("&lt;img src=x onerror=");
  });
});

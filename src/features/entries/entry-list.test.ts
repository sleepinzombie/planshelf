/**
 * @file Tests for the list of plans and docs, its tabs and the form that narrows it, rendered with made-up
 * entries. Text from a file, such as a title, must be shown as text and never as markup.
 */

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { parseFilters } from "./filters";
import { entry, twoProjectEntries as entries } from "@/test/entries";
import { hasLink, html } from "@/test/render";

import { EntryList } from "./entry-list";

vi.mock("next/navigation", async (importOriginal) =>
  (await import("@/test/next-navigation")).navigationMock(
    await importOriginal<typeof import("next/navigation")>(),
  ),
);

describe("EntryList", () => {
  /**
   * Renders the list with filters given as a query string.
   * @param query - The query parameters.
   * @returns The HTML.
   */
  const list = (query: Record<string, string> = {}) =>
    html(createElement(EntryList, { entries, filters: parseFilters(query) }));

  it("shows the entries worth reading, and says how many finished ones are hidden", () => {
    const out = list();

    expect(out).toContain("Showing 4 of 5 entries (1 finished or retired hidden).");
    expect(out).toContain("Plan A: the first");
    expect(out).not.toContain("Plan B");
  });

  it("says nothing about hidden entries when none are, or when the filters already ask for them", () => {
    const nothingHidden = html(
      createElement(EntryList, { entries: entries.slice(0, 1), filters: parseFilters({}) }),
    );

    expect(nothingHidden).toContain("Showing 1 of 1 entry.");
    expect(list({ project: "beta" })).toContain("Showing 2 of 5 entries.");
    expect(list({ status: "done" })).not.toContain("finished or retired hidden");
  });

  it("shows every entry for the status all, without that note", () => {
    const out = list({ status: "all" });

    expect(out).toContain("Showing 5 of 5 entries.");
    expect(out).toContain("Plan B");
    expect(out).not.toContain("finished or retired hidden");
  });

  it("links each title to its page, with the path encoded", () => {
    const out = html(
      createElement(EntryList, {
        entries: [entry("docs/alpha/a b#c.md", "title: Odd name", "status: current")],
        filters: parseFilters({}),
      }),
    );

    expect(out).toMatch(/<a [^>]*href="\/view\/docs\/alpha\/a%20b%23c\.md"[^>]*>.*Odd name/);
  });

  it("has a tab for each status, which changes only the status and marks the one shown", () => {
    const out = list({ project: "alpha", status: "done" });

    expect(out).toMatch(/<nav aria-label="Status"/);
    expect(out).toMatch(/<a [^>]*href="\/entries\?project=alpha&amp;status=all"/);
    expect(out.match(/aria-current="page"/g)).toHaveLength(1);
    expect(out).toMatch(/<a [^>]*aria-current="page"[^>]*>(?:(?!<\/a>).)*>done<\/span>/);
  });

  it("puts the entries under their project, which leads to that project with the same filters", () => {
    const out = list({ type: "plan" });

    expect(hasLink(out, "/entries?project=alpha&amp;type=plan", "alpha")).toBe(true);
    expect(out.match(/<h2/g)).toHaveLength(2);
    expect(list({ project: "alpha" })).not.toContain("<h2");
  });

  it("names the project in each row when the list has several and is not grouped", () => {
    /**
     * Takes the rows out of the page.
     * @param out - The HTML.
     * @returns The HTML from the rows on.
     */
    const rows = (out: string): string => out.slice(out.indexOf('aria-label="Entries"'));

    expect(rows(list({ sort: "newest" }))).toContain('<span class="truncate">beta</span>');
    expect(rows(list({ sort: "newest", project: "beta" }))).not.toContain(">beta</span>");
  });

  it("shows a type, kind, status and date for each entry", () => {
    const out = list({ status: "all" });

    expect(out).toContain("Doc, reference");
    expect(out).toContain("9 January 2026");
    expect(out).toMatch(/bg-teal"><\/span>current<\/span>/);
  });

  it("shows an entry's summary under its title, as text, and nothing when it has none", () => {
    const out = html(
      createElement(EntryList, {
        entries: [
          entry(
            "plans/alpha/2026-01-05-x.md",
            "title: With",
            "status: active",
            "summary: What <b>this</b> does.",
          ),
          entry("plans/alpha/2026-01-06-y.md", "title: Without", "status: active"),
        ],
        filters: parseFilters({}),
      }),
    );

    expect(out).toContain("What &lt;b&gt;this&lt;/b&gt; does.");
    expect(out.match(/line-clamp-2/g)).toHaveLength(1);
  });

  it("keeps every choice in a form that works without a script, the tab's included", () => {
    const out = list({
      project: "alpha",
      type: "plan",
      status: "done",
      kind: "reference",
      sort: "newest",
    });

    expect(out).toMatch(
      /<form [^>]*action="\/entries"[^>]*method="get"|<form [^>]*method="get"[^>]*action="\/entries"/,
    );
    expect(out).toMatch(/<input type="hidden" name="status" value="done"/);
    expect(out).toMatch(/<option value="alpha" selected="">alpha<\/option>/);
    expect(out).toMatch(/<option value="plan" selected="">Plans<\/option>/);
    expect(out).toMatch(/<option value="reference" selected="">reference<\/option>/);
    expect(out).toMatch(/<option value="newest" selected="">Newest first<\/option>/);
    expect(out).toMatch(/<noscript><button type="submit"/);
  });

  it("clears what narrows the list, but not the tab or the order", () => {
    const out = list({ project: "alpha", status: "all", sort: "newest" });

    expect(out).toMatch(/<a [^>]*href="\/entries\?status=all&amp;sort=newest"[^>]*>Clear filters/);
    expect(list({ status: "all", sort: "newest" })).not.toContain("Clear filters");
  });

  it("shows a project that does not exist in the form, so it is clear why nothing matches", () => {
    expect(list({ project: "nowhere" })).toMatch(/<option value="nowhere" selected="">/);
  });

  it("shows the preview of the chosen entry, marks its row and drops it from the tabs and filters", () => {
    const chosen = entries[0]!.path;
    const out = html(
      createElement(EntryList, {
        entries,
        filters: parseFilters({ type: "plan" }),
        chosen,
        preview: "What it says",
      }),
    );

    expect(out).toMatch(/<aside aria-label="Preview".*What it says/);
    expect(out.match(/aria-current="true"/g)).toHaveLength(1);
    expect(out).toMatch(new RegExp(`<a [^>]*data-entry="${chosen}"[^>]*aria-current="true"`));
    expect(out).not.toMatch(/[?;]entry=/);
    expect(list()).not.toContain('aria-label="Preview"');
  });

  it("says when nothing matches", () => {
    expect(list({ project: "nowhere" })).toContain("Nothing matches these filters.");
  });

  it("shows text from a file as text, never as markup", () => {
    const hostile = entry(
      "plans/alpha/2026-01-05-x.md",
      "title: <img src=x onerror=alert(1)><script>alert(1)</script>",
      "status: <b>active</b>",
    );
    const out = html(
      createElement(EntryList, { entries: [hostile], filters: parseFilters({ status: "all" }) }),
    );

    expect(out).not.toMatch(/<(img|script|b)\b/i);
    expect(out).toContain(
      "&lt;img src=x onerror=alert(1)&gt;&lt;script&gt;alert(1)&lt;/script&gt;",
    );
    expect(out).toContain("&lt;b&gt;active&lt;/b&gt;");
  });
});

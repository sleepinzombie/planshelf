/**
 * @file Tests for the list of plans and docs and the form that narrows it, rendered with made-up
 * entries. Text from a file, such as a title, must be shown as text and never as markup.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { parseFilters } from "./filters";
import { entry, twoProjectEntries as entries } from "@/test/entries";
import { html } from "@/test/render";

import { EntryList } from "./entry-list";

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

  it("shows each filter that is set as a chip that removes only that filter", () => {
    const out = list({ project: "alpha", type: "plan" });

    expect(out).toContain('aria-label="Filters that are set"');
    expect(out).toMatch(/<a [^>]*href="\/entries\?type=plan"[^>]*>Project: alpha/);
    expect(out).toMatch(/<a [^>]*href="\/entries\?project=alpha"[^>]*>Type: plan/);
    expect(list()).not.toContain("Filters that are set");
  });

  it("shows a type, kind, status and date for each entry, with the path under its title", () => {
    const out = list({ status: "all" });

    expect(out).toContain('text-muted">docs/alpha/notes.md</span>');
    expect(out).toContain("doc, reference");
    expect(out).toContain("9 January 2026");
    expect(out).toContain(">current</span>");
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

  it("keeps the filters in the form, so applying one does not lose the others", () => {
    const out = list({ project: "alpha", type: "plan", status: "done", kind: "reference" });

    expect(out).toMatch(
      /<form [^>]*action="\/entries"[^>]*method="get"|<form [^>]*method="get"[^>]*action="\/entries"/,
    );
    expect(out).toMatch(/<option value="alpha" selected="">alpha<\/option>/);
    expect(out).toMatch(/<option value="plan" selected="">Plans<\/option>/);
    expect(out).toMatch(/<option value="done" selected="">done<\/option>/);
    expect(out).toMatch(/<option value="reference" selected="">reference<\/option>/);
    expect(out).toContain('href="/entries"');
  });

  it("offers a status a file uses by mistake, so the file can be found", () => {
    const out = html(
      createElement(EntryList, {
        entries: [...entries, entry("docs/alpha/x.md", "status: wip")],
        filters: parseFilters({ status: "wip" }),
      }),
    );

    expect(out).toMatch(/<option value="wip" selected="">wip<\/option>/);
    expect(out).toContain("Showing 1 of 6 entries.");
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

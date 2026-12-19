/**
 * @file Tests for a document's log page: its tabs and its entries, which are rendered as Markdown
 * and never as markup of their own.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { NO_REPO } from "@/lib/markdown/context";
import { entry } from "@/test/entries";
import { hasLink, html } from "@/test/render";

import { LogView } from "./log-view";

describe("LogView", () => {
  const doc = entry("plans/alpha/2026-01-02-b.md", "title: Plan B", "status: active");
  const githubUrl = "https://github.com/example-owner/example-plans/blob/abc/plans/alpha/b.md";

  /**
   * Renders the page for some entries.
   * @param entries - The log's entries.
   * @returns The HTML.
   */
  const view = (entries: Parameters<typeof LogView>[0]["entries"]) =>
    html(
      createElement(LogView, {
        title: doc.title,
        entry: doc,
        path: doc.path,
        titles: new Map(),
        githubUrl,
        context: NO_REPO,
        historyHref: "/history/plans/alpha/2026-01-02-b.md",
        entries,
      }),
    );

  it("marks Log as the current tab and links back to Read", () => {
    const out = view([{ date: "2026-01-02", body: "created" }]);

    expect(out).toMatch(/<span aria-current="page"[^>]*>Log<\/span>/);
    expect(hasLink(out, "/view/plans/alpha/2026-01-02-b.md", "Read")).toBe(true);
    expect(hasLink(out, "/changes/plans/alpha/2026-01-02-b.md", "Changes")).toBe(true);
  });

  it("shows each entry with its date, and an undated one without a date", () => {
    const out = view([
      { date: "2026-01-02", body: "shipped `v1.0.0`" },
      { date: null, body: "a note" },
    ]);

    expect(out).toContain('<time dateTime="2026-01-02"');
    expect(out).toContain("<code>v1.0.0</code>");
    expect(out.match(/<time /g)).toHaveLength(1);
    expect(out).toContain("a note");
  });

  it("renders an entry through the Markdown pipeline, so a script in it does nothing", () => {
    const out = view([
      { date: "2026-01-02", body: "<script>alert(1)</script> [x](javascript:alert(1))" },
    ]);

    expect(out).not.toContain("<script");
    expect(out).not.toContain('href="javascript:');
  });
});

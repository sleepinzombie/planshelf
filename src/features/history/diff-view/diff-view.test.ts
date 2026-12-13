/**
 * @file Tests for the comparison of two versions of a file, rendered with made-up commits. Every
 * line must be shown as text, never as markup.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { DiffView } from "./diff-view";

describe("DiffView", () => {
  const NEW = "c".repeat(40);
  const OLD = "a".repeat(40);
  const commits = [
    { sha: NEW, date: "2026-01-02T03:04:05Z", author: "Example Author", message: "Second" },
    { sha: OLD, date: "2026-01-01T03:04:05Z", author: "Example Author", message: "<b>First</b>" },
  ];

  it("shows a comparison with the changed lines marked, and every line as text", () => {
    const out = html(
      createElement(DiffView, {
        title: "A plan",
        path: "plans/p/a.md",
        from: commits[1]!,
        to: commits[0]!,
        rows: [
          { type: "same", text: "kept", oldNo: 1, newNo: 1 },
          { type: "remove", text: "<script>old()</script>", oldNo: 2, newNo: null },
          { type: "add", text: "new", oldNo: null, newNo: 2 },
          { type: "gap", skipped: 4 },
        ],
        added: 1,
        removed: 1,
      }),
    );

    expect(out).toContain("1 line added, 1 line removed.");
    expect(out).toContain("4 unchanged lines");
    expect(out).toContain("removed: ");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;old()");
  });

  it("lets the reader switch between the unified and the side by side layout, with each choice a link", () => {
    const rows = [
      { type: "same" as const, text: "kept", oldNo: 1, newNo: 1 },
      { type: "remove" as const, text: "old", oldNo: 2, newNo: null },
      { type: "add" as const, text: "new", oldNo: null, newNo: 2 },
    ];
    const base = {
      title: "T",
      path: "plans/p/a.md",
      from: commits[1]!,
      to: commits[0]!,
      rows,
      added: 1,
      removed: 1,
    };
    const unified = html(createElement(DiffView, base));
    const split = html(createElement(DiffView, { ...base, layout: "split" }));

    expect(unified).toMatch(/<a [^>]*aria-current="true"[^>]*>unified<\/a>/);
    expect(unified).toContain(
      `href="/compare/plans/p/a.md?from=${OLD}&amp;to=${NEW}&amp;layout=split"`,
    );
    expect(split).toMatch(/<a [^>]*aria-current="true"[^>]*>split<\/a>/);
    // Side by side, the removed and the added line share one row.
    expect(split.match(/<tr[ >]/g)).toHaveLength(2);
    expect(unified.match(/<tr[ >]/g)).toHaveLength(3);
  });

  it("says when versions are identical or too large to compare", () => {
    const base = { title: "T", path: "plans/p/a.md", from: commits[1]!, to: commits[0]! };

    expect(html(createElement(DiffView, { ...base, rows: [], added: 0, removed: 0 }))).toContain(
      "identical",
    );
    expect(html(createElement(DiffView, { ...base, rows: null, added: 0, removed: 0 }))).toContain(
      "too large to compare",
    );
  });
});

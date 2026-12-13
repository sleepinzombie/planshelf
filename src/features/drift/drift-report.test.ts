/**
 * @file Tests for the drift page's content: every place where the index file and the files
 * disagree, grouped by kind.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { DriftReport } from "./drift-report";

describe("DriftReport", () => {
  const groups = [
    {
      kind: "missing-row" as const,
      title: "Files with no row in the index",
      fix: "Add a row.",
      items: [
        { path: "plans/p/a.md", message: "plans/p/a.md has no row in INDEX.md", exists: true },
      ],
    },
    {
      kind: "missing-file" as const,
      title: "Rows for files that do not exist",
      fix: "Remove the row.",
      items: [
        { path: "plans/p/gone.md", message: "INDEX.md links plans/p/gone.md", exists: false },
      ],
    },
  ];

  it("lists each problem under its group, linking only files that exist", () => {
    const out = html(createElement(DriftReport, { noIndex: false, groups }));

    expect(out).toContain("Files with no row in the index (1)");
    expect(out).toContain('href="/view/plans/p/a.md"');
    expect(out).not.toContain('href="/view/plans/p/gone.md"');
  });

  it("says when everything is in order, and when there is no index", () => {
    expect(html(createElement(DriftReport, { noIndex: false, groups: [] }))).toContain(
      "agrees with the files",
    );
    expect(html(createElement(DriftReport, { noIndex: true, groups: [] }))).toContain(
      "no INDEX.md",
    );
  });

  it("shows a message as text, never as markup", () => {
    const hostile = [
      { ...groups[0]!, items: [{ path: "x", message: "<script>x</script>", exists: false }] },
    ];

    expect(html(createElement(DriftReport, { noIndex: false, groups: hostile }))).not.toContain(
      "<script>",
    );
  });
});

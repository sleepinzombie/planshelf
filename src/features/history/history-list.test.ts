/**
 * @file Tests for a file's history as a list and as a timeline, rendered with made-up commits.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { HistoryList } from "./history-list";

describe("HistoryList", () => {
  const NEW = "c".repeat(40);
  const OLD = "a".repeat(40);
  const commits = [
    { sha: NEW, date: "2026-01-02T03:04:05Z", author: "Example Author", message: "Second" },
    { sha: OLD, date: "2026-01-01T03:04:05Z", author: "Example Author", message: "<b>First</b>" },
  ];

  it("lists each commit with links to read it and to compare it with the one before", () => {
    const out = html(
      createElement(HistoryList, {
        title: "A plan",
        path: "plans/p/a.md",
        commits,
        currentHref: "/view/plans/p/a.md",
      }),
    );

    expect(out).toContain("2 versions");
    expect(out).toContain(`href="/version/plans/p/a.md?at=${NEW}"`);
    expect(out).toContain(`href="/version/plans/p/a.md?at=${OLD}"`);
    expect(out).toContain(`href="/compare/plans/p/a.md?from=${OLD}&amp;to=${NEW}"`);
    expect(out).toMatch(/<form [^>]*action="\/compare\/plans\/p\/a\.md"/);
    expect(out).toContain("2 January 2026, 03:04 UTC");
    expect(out).not.toContain("<b>First</b>");
  });

  it("offers no comparison for a file with one version, and says so for one with none", () => {
    const one = html(
      createElement(HistoryList, {
        title: "T",
        path: "plans/p/a.md",
        commits: commits.slice(0, 1),
        currentHref: "/x",
      }),
    );
    const none = html(
      createElement(HistoryList, {
        title: "T",
        path: "plans/p/a.md",
        commits: [],
        currentHref: "/x",
      }),
    );

    expect(one).not.toContain("<form");
    expect(one).not.toContain("/compare/");
    expect(none).toContain("No commits were found");
  });

  it("shows the versions of a file as a timeline, with the newest marked current", () => {
    const out = html(
      createElement(HistoryList, {
        title: "T",
        path: "plans/p/a.md",
        commits,
        currentHref: "/x",
      }),
    );

    expect(out.match(/>current<\/span>/g)).toHaveLength(1);
    expect(out).toContain("View this version");
  });
});
